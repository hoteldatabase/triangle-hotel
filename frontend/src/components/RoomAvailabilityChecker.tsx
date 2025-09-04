import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { CalendarIcon, Users, Bed, Wifi, Coffee, Car, Tv } from "lucide-react";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";

interface Room {
  id: string;
  room_number: string;
  room_type: string;
  description: string;
  price_per_night: number;
  max_occupancy: number;
  amenities: string[];
  images: string[];
}

const RoomAvailabilityChecker = () => {
  const [checkInDate, setCheckInDate] = useState<Date>();
  const [checkOutDate, setCheckOutDate] = useState<Date>();
  const [guests, setGuests] = useState(1);
  const [availableRooms, setAvailableRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [showBookingForm, setShowBookingForm] = useState(false);
  const [guestInfo, setGuestInfo] = useState({
    name: "",
    email: "",
    phone: "",
    children: 0
  });
  const { toast } = useToast();
  const navigate = useNavigate();

  const searchAvailableRooms = async () => {
    if (!checkInDate || !checkOutDate) {
      toast({
        title: "Error",
        description: "Please select check-in and check-out dates",
        variant: "destructive",
      });
      return;
    }

    if (checkOutDate <= checkInDate) {
      toast({
        title: "Error",
        description: "Check-out date must be after check-in date",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    setSearching(true);
    
    try {
      const { data, error } = await supabase.rpc('get_available_rooms', {
        check_in_param: format(checkInDate, 'yyyy-MM-dd'),
        check_out_param: format(checkOutDate, 'yyyy-MM-dd')
      });

      if (error) throw error;
      
      // Filter by guest capacity
      const filteredRooms = data.filter((room: Room) => room.max_occupancy >= guests);
      setAvailableRooms(filteredRooms);
      
      if (filteredRooms.length === 0) {
        toast({
          title: "No rooms available",
          description: "No rooms are available for the selected dates and guest count",
        });
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to search available rooms",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const calculateNights = () => {
    if (!checkInDate || !checkOutDate) return 0;
    return Math.ceil((checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24));
  };

  const calculateTotal = (pricePerNight: number) => {
    return calculateNights() * pricePerNight;
  };

  const handleBookRoom = (room: Room) => {
    setSelectedRoom(room);
    setShowBookingForm(true);
  };

  const submitBooking = async () => {
    if (!selectedRoom || !checkInDate || !checkOutDate) return;

    if (!guestInfo.name || !guestInfo.email) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    // Prepare booking data and redirect to payment page
    const bookingData = {
      room: {
        id: selectedRoom.id,
        room_number: selectedRoom.room_number,
        room_type: selectedRoom.room_type,
        price_per_night: selectedRoom.price_per_night
      },
      guestInfo: {
        name: guestInfo.name,
        email: guestInfo.email,
        phone: guestInfo.phone,
        children: guestInfo.children
      },
      dates: {
        checkIn: checkInDate,
        checkOut: checkOutDate
      },
      guests: guests
    };

    // Redirect to payment page with booking data
    navigate('/payment', { state: { bookingData } });
  };



  const getAmenityIcon = (amenity: string) => {
    switch (amenity.toLowerCase()) {
      case 'wifi': return <Wifi className="h-4 w-4" />;
      case 'tv': return <Tv className="h-4 w-4" />;
      case 'coffee maker': return <Coffee className="h-4 w-4" />;
      case 'parking': return <Car className="h-4 w-4" />;
      default: return <Bed className="h-4 w-4" />;
    }
  };

  const getGroupedRooms = () => {
    const grouped: {
      room_type: string;
      total_available: number;
      price_per_night: number;
      description: string;
      max_occupancy: number;
      room_numbers: string[];
      amenities: string[];
      rooms: Room[];
    }[] = [];

    const roomTypes = Array.from(new Set(availableRooms.map(room => room.room_type)));

    roomTypes.forEach(type => {
      const roomsOfType = availableRooms.filter(room => room.room_type === type);
      const totalAvailable = roomsOfType.length;
      const pricePerNight = roomsOfType[0]?.price_per_night || 0;
      const description = roomsOfType[0]?.description || '';
      const maxOccupancy = roomsOfType[0]?.max_occupancy || 0;
      const roomNumbers = roomsOfType.map(room => room.room_number);
      const amenities = Array.from(new Set(roomsOfType.flatMap(room => room.amenities)));

      grouped.push({
        room_type: type,
        total_available: totalAvailable,
        price_per_night: pricePerNight,
        description: description,
        max_occupancy: maxOccupancy,
        room_numbers: roomNumbers,
        amenities: amenities,
        rooms: roomsOfType
      });
    });

    return grouped.sort((a, b) => b.total_available - a.total_available);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Search Form */}
      <Card>
        <CardHeader>
          <CardTitle className="text-center">Check Room Availability</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <Label>Check-in Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !checkInDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {checkInDate ? format(checkInDate, "PPP") : "Select date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={checkInDate}
                    onSelect={setCheckInDate}
                    disabled={(date) => date < new Date()}
                    initialFocus
                    className="pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div>
              <Label>Check-out Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !checkOutDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {checkOutDate ? format(checkOutDate, "PPP") : "Select date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={checkOutDate}
                    onSelect={setCheckOutDate}
                    disabled={(date) => date <= (checkInDate || new Date())}
                    initialFocus
                    className="pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div>
              <Label htmlFor="guests">Adults</Label>
              <Input
                id="guests"
                type="number"
                min="1"
                max="10"
                value={guests}
                onChange={(e) => setGuests(parseInt(e.target.value) || 1)}
              />
            </div>

            <div className="flex items-end">
              <Button 
                onClick={searchAvailableRooms}
                disabled={loading}
                className="w-full"
              >
                {loading ? "Searching..." : "Search Rooms"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Available Rooms */}
      {searching && (
        <div className="space-y-4">
          <h3 className="text-xl font-semibold">
            Available Room Types ({getGroupedRooms().length} types found)
          </h3>
          
          {availableRooms.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {getGroupedRooms().map((group, index) => (
                <Card key={index} className="overflow-hidden">
                  <CardHeader className="pb-2">
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-lg">{group.room_type}</CardTitle>
                        <Badge variant="outline">Available</Badge>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold">${group.price_per_night}</div>
                        <div className="text-sm text-muted-foreground">per night</div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-sm text-muted-foreground">{group.description}</p>
                    
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4" />
                      <span className="text-sm">Up to {group.max_occupancy} guests</span>
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {group.amenities?.slice(0, 4).map((amenity) => (
                        <Badge key={amenity} variant="secondary" className="text-xs flex items-center gap-1">
                          {getAmenityIcon(amenity)}
                          {amenity}
                        </Badge>
                      ))}
                      {group.amenities?.length > 4 && (
                        <Badge variant="outline" className="text-xs">
                          +{group.amenities.length - 4} more
                        </Badge>
                      )}
                    </div>

                    <div className="border-t pt-4">
                      <div className="flex justify-between items-center mb-2">
                        <span>Total for {calculateNights()} nights:</span>
                        <span className="font-bold">${calculateTotal(group.price_per_night)}</span>
                      </div>
                                             <Button 
                         onClick={() => handleBookRoom(group.rooms[0])}
                         className="w-full"
                       >
                         Book
                       </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : searching && !loading && (
            <Card>
              <CardContent className="text-center py-8">
                <Bed className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">No rooms available</h3>
                <p className="text-muted-foreground">
                  Try different dates or reduce the number of guests
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Booking Form Dialog */}
      <Dialog open={showBookingForm} onOpenChange={setShowBookingForm}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Complete Your Booking</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {selectedRoom && (
              <div className="bg-muted p-4 rounded-lg">
                <h4 className="font-semibold">Room {selectedRoom.room_number}</h4>
                <p className="text-sm text-muted-foreground">{selectedRoom.room_type}</p>
                <p className="text-sm">
                  {format(checkInDate!, "MMM dd")} - {format(checkOutDate!, "MMM dd, yyyy")}
                </p>
                <p className="font-bold">Total: ${calculateTotal(selectedRoom.price_per_night)}</p>
              </div>
            )}

            <div className="space-y-3">
              <div>
                <Label htmlFor="name">Full Name *</Label>
                <Input
                  id="name"
                  value={guestInfo.name}
                  onChange={(e) => setGuestInfo(prev => ({ ...prev, name: e.target.value }))}
                  required
                />
              </div>

              <div>
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  value={guestInfo.email}
                  onChange={(e) => setGuestInfo(prev => ({ ...prev, email: e.target.value }))}
                  required
                />
              </div>

              <div>
                <Label htmlFor="phone">Phone Number</Label>
                <Input
                  id="phone"
                  value={guestInfo.phone}
                  onChange={(e) => setGuestInfo(prev => ({ ...prev, phone: e.target.value }))}
                />
              </div>

              <div>
                <Label htmlFor="children">Children</Label>
                <Input
                  id="children"
                  type="number"
                  min="0"
                  value={guestInfo.children}
                  onChange={(e) => setGuestInfo(prev => ({ ...prev, children: parseInt(e.target.value) || 0 }))}
                />
              </div>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setShowBookingForm(false)} className="flex-1">
                Cancel
              </Button>
              <Button onClick={submitBooking} className="flex-1">
                Confirm Booking
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default RoomAvailabilityChecker;