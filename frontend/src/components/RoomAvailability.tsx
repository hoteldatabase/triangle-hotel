import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useToast } from "@/hooks/use-toast";
import { CalendarIcon, Bed, Users, DollarSign, CheckCircle, XCircle } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface Room {
  id: string;
  room_number: string;
  room_type: string;
  description: string | null;
  price_per_night: number;
  max_occupancy: number;
  amenities: string[] | null;
  images: string[] | null;
  is_active: boolean;
}

interface RoomWithAvailability extends Room {
  is_available: boolean;
  next_booking?: {
    check_in_date: string;
    check_out_date: string;
    guest_name: string;
  };
}

const RoomAvailability = () => {
  const [rooms, setRooms] = useState<RoomWithAvailability[]>([]);
  const [loading, setLoading] = useState(true);
  const [checkInDate, setCheckInDate] = useState<Date>();
  const [checkOutDate, setCheckOutDate] = useState<Date>();
  const { toast } = useToast();

  useEffect(() => {
    fetchRoomsWithAvailability();
  }, [checkInDate, checkOutDate]);

  const fetchRoomsWithAvailability = async () => {
    try {
      setLoading(true);

      if (checkInDate && checkOutDate) {
        // Get available rooms for selected dates
        const { data: availableRooms, error: availableError } = await supabase
          .rpc('get_available_rooms', {
            check_in_param: format(checkInDate, 'yyyy-MM-dd'),
            check_out_param: format(checkOutDate, 'yyyy-MM-dd')
          });

        if (availableError) throw availableError;

        // Get all rooms
        const { data: allRooms, error: roomsError } = await supabase
          .from("rooms")
          .select("*")
          .eq("is_active", true)
          .order("room_number");

        if (roomsError) throw roomsError;

        // Combine data
        const roomsWithAvailability: RoomWithAvailability[] = allRooms.map(room => ({
          ...room,
          is_available: availableRooms.some((availableRoom: any) => availableRoom.id === room.id)
        }));

        // Get next booking for unavailable rooms
        for (const room of roomsWithAvailability) {
          if (!room.is_available) {
            const { data: nextBooking } = await supabase
              .from("bookings")
              .select("check_in_date, check_out_date, guest_name")
              .eq("room_id", room.id)
              .eq("status", "confirmed")
              .gte("check_out_date", format(new Date(), 'yyyy-MM-dd'))
              .order("check_in_date")
              .limit(1)
              .single();

            if (nextBooking) {
              room.next_booking = nextBooking;
            }
          }
        }

        setRooms(roomsWithAvailability);
      } else {
        // Just get all rooms without availability check
        const { data: allRooms, error: roomsError } = await supabase
          .from("rooms")
          .select("*")
          .eq("is_active", true)
          .order("room_number");

        if (roomsError) throw roomsError;

        const roomsWithAvailability: RoomWithAvailability[] = allRooms.map(room => ({
          ...room,
          is_available: true // Default to available when no dates selected
        }));

        setRooms(roomsWithAvailability);
      }
    } catch (error) {
      console.error("Error fetching rooms:", error);
      toast({
        title: "Error",
        description: "Failed to fetch room availability",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const clearDates = () => {
    setCheckInDate(undefined);
    setCheckOutDate(undefined);
  };

  if (loading) {
    return <div className="flex justify-center p-8">Loading room availability...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold">Room Availability</h2>
          <p className="text-muted-foreground">Check room availability for specific dates</p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-2">
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-full sm:w-[200px] justify-start text-left font-normal",
                  !checkInDate && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {checkInDate ? format(checkInDate, "PPP") : "Check-in date"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={checkInDate}
                onSelect={setCheckInDate}
                disabled={(date) => date < new Date()}
                className="p-3 pointer-events-auto"
              />
            </PopoverContent>
          </Popover>

          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-full sm:w-[200px] justify-start text-left font-normal",
                  !checkOutDate && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {checkOutDate ? format(checkOutDate, "PPP") : "Check-out date"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={checkOutDate}
                onSelect={setCheckOutDate}
                disabled={(date) => date <= (checkInDate || new Date())}
                className="p-3 pointer-events-auto"
              />
            </PopoverContent>
          </Popover>

          {(checkInDate || checkOutDate) && (
            <Button variant="outline" onClick={clearDates}>
              Clear Dates
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {rooms.map((room) => (
          <Card key={room.id} className={`relative ${!room.is_available ? 'border-destructive/20 bg-destructive/5' : 'border-primary/20 bg-primary/5'}`}>
            <CardHeader className="pb-3">
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="text-lg">Room {room.room_number}</CardTitle>
                  <p className="text-sm text-muted-foreground">{room.room_type}</p>
                </div>
                <Badge 
                  variant={room.is_available ? "default" : "destructive"}
                  className="flex items-center gap-1"
                >
                  {room.is_available ? (
                    <>
                      <CheckCircle className="h-3 w-3" />
                      Available
                    </>
                  ) : (
                    <>
                      <XCircle className="h-3 w-3" />
                      Occupied
                    </>
                  )}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center space-x-4 text-sm">
                  <div className="flex items-center">
                    <DollarSign className="h-4 w-4 mr-1" />
                    <span className="font-medium">${room.price_per_night}</span>
                    <span className="text-muted-foreground">/night</span>
                  </div>
                  <div className="flex items-center">
                    <Users className="h-4 w-4 mr-1" />
                    <span>{room.max_occupancy} guests</span>
                  </div>
                </div>

                {room.description && (
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {room.description}
                  </p>
                )}

                {room.amenities && room.amenities.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {room.amenities.slice(0, 3).map((amenity, index) => (
                      <Badge key={index} variant="outline" className="text-xs">
                        {amenity}
                      </Badge>
                    ))}
                    {room.amenities.length > 3 && (
                      <Badge variant="outline" className="text-xs">
                        +{room.amenities.length - 3} more
                      </Badge>
                    )}
                  </div>
                )}

                {!room.is_available && room.next_booking && (
                  <div className="bg-destructive/10 p-3 rounded-md">
                    <p className="text-sm font-medium text-destructive mb-1">Current Booking:</p>
                    <p className="text-xs text-muted-foreground">
                      Guest: {room.next_booking.guest_name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(room.next_booking.check_in_date), "MMM dd")} - {format(new Date(room.next_booking.check_out_date), "MMM dd, yyyy")}
                    </p>
                  </div>
                )}

                {checkInDate && checkOutDate && room.is_available && (
                  <div className="bg-primary/10 p-3 rounded-md">
                    <p className="text-sm font-medium text-primary mb-1">Available for selected dates</p>
                    <p className="text-xs text-muted-foreground">
                      {format(checkInDate, "MMM dd")} - {format(checkOutDate, "MMM dd, yyyy")}
                    </p>
                    {checkInDate && checkOutDate && (
                      <p className="text-xs text-muted-foreground">
                        Total: ${room.price_per_night * Math.ceil((checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24))}
                        {' '}for {Math.ceil((checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24))} nights
                      </p>
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {rooms.length === 0 && (
        <div className="text-center py-12">
          <Bed className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-lg font-semibold mb-2">No rooms found</h3>
          <p className="text-muted-foreground">No active rooms are available</p>
        </div>
      )}

      {checkInDate && checkOutDate && (
        <div className="bg-muted/50 p-6 rounded-lg">
          <h3 className="font-semibold mb-2">Availability Summary</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">{rooms.filter(r => r.is_available).length}</div>
              <div className="text-muted-foreground">Available</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-destructive">{rooms.filter(r => !r.is_available).length}</div>
              <div className="text-muted-foreground">Occupied</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold">{rooms.length}</div>
              <div className="text-muted-foreground">Total Rooms</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold">{Math.round((rooms.filter(r => r.is_available).length / rooms.length) * 100)}%</div>
              <div className="text-muted-foreground">Availability</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RoomAvailability;