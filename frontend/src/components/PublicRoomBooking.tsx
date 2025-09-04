import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { CalendarIcon, Users, DollarSign, Bed } from "lucide-react";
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
}

const PublicRoomBooking = () => {
  const [availableRooms, setAvailableRooms] = useState<Room[]>([]);
  const [checkInDate, setCheckInDate] = useState<Date>();
  const [checkOutDate, setCheckOutDate] = useState<Date>();
  const [adults, setAdults] = useState("1");
  const [children, setChildren] = useState("0");
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [loading, setLoading] = useState(false);
  const [bookingStep, setBookingStep] = useState(1);
  
  const [guestInfo, setGuestInfo] = useState({
    name: "",
    email: "",
    phone: "",
    specialRequests: ""
  });

  const { toast } = useToast();

  const searchRooms = async () => {
    if (!checkInDate || !checkOutDate) {
      toast({
        title: "Please select dates",
        description: "Both check-in and check-out dates are required",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);
      const { data, error } = await supabase
        .rpc('get_available_rooms', {
          check_in_param: format(checkInDate, 'yyyy-MM-dd'),
          check_out_param: format(checkOutDate, 'yyyy-MM-dd')
        });

      if (error) throw error;
      setAvailableRooms(data || []);
      setBookingStep(2);
    } catch (error) {
      console.error("Error searching rooms:", error);
      toast({
        title: "Search failed",
        description: "Unable to search for available rooms",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const calculateTotal = () => {
    if (!selectedRoom || !checkInDate || !checkOutDate) return 0;
    const nights = Math.ceil((checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24));
    return selectedRoom.price_per_night * nights;
  };

  const submitBooking = async () => {
    if (!selectedRoom || !checkInDate || !checkOutDate) return;

    try {
      setLoading(true);
      const nights = Math.ceil((checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24));
      
      const { error } = await supabase
        .from("bookings")
        .insert([{
          room_id: selectedRoom.id,
          guest_name: guestInfo.name,
          guest_email: guestInfo.email,
          guest_phone: guestInfo.phone || null,
          check_in_date: format(checkInDate, 'yyyy-MM-dd'),
          check_out_date: format(checkOutDate, 'yyyy-MM-dd'),
          adults: parseInt(adults),
          children: parseInt(children),
          total_amount: calculateTotal(),
          special_requests: guestInfo.specialRequests || null,
        }]);

      if (error) throw error;

      toast({
        title: "Booking confirmed!",
        description: "Your reservation has been successfully created",
      });

      // Reset form
      setBookingStep(1);
      setSelectedRoom(null);
      setGuestInfo({ name: "", email: "", phone: "", specialRequests: "" });
    } catch (error: any) {
      console.error("Error creating booking:", error);
      toast({
        title: "Booking failed",
        description: error.message || "Unable to create booking",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-8">
      <div className="text-center">
        <h1 className="text-3xl font-bold mb-2">Book Your Stay</h1>
        <p className="text-muted-foreground">Find and book the perfect room for your visit</p>
      </div>

      {bookingStep === 1 && (
        <Card className="max-w-2xl mx-auto">
          <CardHeader>
            <CardTitle>Search Available Rooms</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Check-in Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !checkInDate && "text-muted-foreground")}>
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {checkInDate ? format(checkInDate, "PPP") : "Select date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar mode="single" selected={checkInDate} onSelect={setCheckInDate} disabled={(date) => date < new Date()} className="p-3 pointer-events-auto" />
                  </PopoverContent>
                </Popover>
              </div>
              <div>
                <Label>Check-out Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !checkOutDate && "text-muted-foreground")}>
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {checkOutDate ? format(checkOutDate, "PPP") : "Select date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar mode="single" selected={checkOutDate} onSelect={setCheckOutDate} disabled={(date) => date <= (checkInDate || new Date())} className="p-3 pointer-events-auto" />
                  </PopoverContent>
                </Popover>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Adults</Label>
                <Select value={adults} onValueChange={setAdults}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[1,2,3,4,5,6].map(num => (
                      <SelectItem key={num} value={num.toString()}>{num} adult{num > 1 ? 's' : ''}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Children</Label>
                <Select value={children} onValueChange={setChildren}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[0,1,2,3,4].map(num => (
                      <SelectItem key={num} value={num.toString()}>{num} child{num !== 1 ? 'ren' : ''}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Button onClick={searchRooms} className="w-full" disabled={loading}>
              {loading ? "Searching..." : "Search Rooms"}
            </Button>
          </CardContent>
        </Card>
      )}

      {bookingStep === 2 && (
        <div className="space-y-6">
          <Button variant="outline" onClick={() => setBookingStep(1)}>← Back to Search</Button>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {availableRooms.map((room) => (
              <Card key={room.id} className={`cursor-pointer transition-all ${selectedRoom?.id === room.id ? 'ring-2 ring-primary' : ''}`} onClick={() => setSelectedRoom(room)}>
                <CardHeader>
                  <CardTitle className="flex justify-between">
                    Room {room.room_number}
                    <span className="text-lg">${room.price_per_night}/night</span>
                  </CardTitle>
                  <p className="text-muted-foreground">{room.room_type}</p>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex items-center">
                      <Users className="h-4 w-4 mr-2" />
                      <span>Up to {room.max_occupancy} guests</span>
                    </div>
                    {room.description && <p className="text-sm text-muted-foreground">{room.description}</p>}
                  </div>
                  {selectedRoom?.id === room.id && (
                    <Button className="w-full mt-4" onClick={() => setBookingStep(3)}>
                      Continue with this room
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {bookingStep === 3 && selectedRoom && (
        <div className="max-w-2xl mx-auto space-y-6">
          <Button variant="outline" onClick={() => setBookingStep(2)}>← Back to Rooms</Button>
          
          <Card>
            <CardHeader>
              <CardTitle>Guest Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Full Name *</Label>
                  <Input value={guestInfo.name} onChange={(e) => setGuestInfo({...guestInfo, name: e.target.value})} required />
                </div>
                <div>
                  <Label>Email *</Label>
                  <Input type="email" value={guestInfo.email} onChange={(e) => setGuestInfo({...guestInfo, email: e.target.value})} required />
                </div>
              </div>
              <div>
                <Label>Phone Number</Label>
                <Input value={guestInfo.phone} onChange={(e) => setGuestInfo({...guestInfo, phone: e.target.value})} />
              </div>
              <div>
                <Label>Special Requests</Label>
                <Textarea value={guestInfo.specialRequests} onChange={(e) => setGuestInfo({...guestInfo, specialRequests: e.target.value})} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Booking Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span>Room:</span>
                  <span>{selectedRoom.room_number} - {selectedRoom.room_type}</span>
                </div>
                <div className="flex justify-between">
                  <span>Dates:</span>
                  <span>{checkInDate && format(checkInDate, "MMM dd")} - {checkOutDate && format(checkOutDate, "MMM dd, yyyy")}</span>
                </div>
                <div className="flex justify-between">
                  <span>Guests:</span>
                  <span>{adults} adults{parseInt(children) > 0 && `, ${children} children`}</span>
                </div>
                <div className="flex justify-between font-bold text-lg">
                  <span>Total:</span>
                  <span>${calculateTotal()}</span>
                </div>
              </div>
              <Button className="w-full mt-4" onClick={submitBooking} disabled={loading || !guestInfo.name || !guestInfo.email}>
                {loading ? "Confirming..." : "Confirm Booking"}
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default PublicRoomBooking;