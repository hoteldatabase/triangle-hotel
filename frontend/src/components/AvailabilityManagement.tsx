import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { CalendarDays, Bed, Users, Settings } from "lucide-react";
import { format, addDays } from "date-fns";

interface RoomUnit {
  id: string;
  unit_number: string;
  status: string;
  room_id: string;
  rooms: {
    room_number: string;
    room_type: string;
    price_per_night: number;
  };
}

interface Booking {
  id: string;
  room_unit_id: string;
  check_in_date: string;
  check_out_date: string;
  guest_name: string;
  status: string;
}

const AvailabilityManagement = () => {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [roomUnits, setRoomUnits] = useState<RoomUnit[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [selectedRoomType, setSelectedRoomType] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchRoomUnits();
    fetchBookings();
  }, []);

  const fetchRoomUnits = async () => {
    try {
      const { data, error } = await supabase
        .from("room_units")
        .select(`
          *,
          rooms (
            room_number,
            room_type,
            price_per_night
          )
        `)
        .order("unit_number");

      if (error) throw error;
      setRoomUnits(data || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to fetch room units",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchBookings = async () => {
    try {
      const { data, error } = await supabase
        .from("bookings")
        .select("*")
        .in("status", ["confirmed", "checked_in"])
        .order("check_in_date");

      if (error) throw error;
      setBookings(data || []);
    } catch (error: any) {
      console.error("Failed to fetch bookings:", error);
    }
  };

  const updateRoomStatus = async (unitId: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from("room_units")
        .update({ status: newStatus })
        .eq("id", unitId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Room status updated successfully",
      });

      fetchRoomUnits();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "available": return "default";
      case "occupied": return "destructive";
      case "cleaning": return "secondary";
      case "maintenance": return "outline";
      default: return "default";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "available": return <Bed className="h-4 w-4" />;
      case "occupied": return <Users className="h-4 w-4" />;
      case "cleaning": return <Settings className="h-4 w-4" />;
      case "maintenance": return <Settings className="h-4 w-4" />;
      default: return <Bed className="h-4 w-4" />;
    }
  };

  const isUnitBookedOnDate = (unitId: string, date: Date) => {
    return bookings.some(booking => {
      const checkIn = new Date(booking.check_in_date);
      const checkOut = new Date(booking.check_out_date);
      return booking.room_unit_id === unitId && date >= checkIn && date < checkOut;
    });
  };

  const getAvailabilityForNext7Days = () => {
    const days = [];
    for (let i = 0; i < 7; i++) {
      const date = addDays(new Date(), i);
      const availableUnits = roomUnits.filter(unit => {
        if (selectedRoomType !== "all" && unit.rooms.room_type !== selectedRoomType) {
          return false;
        }
        return unit.status === "available" && !isUnitBookedOnDate(unit.id, date);
      });
      
      days.push({
        date,
        available: availableUnits.length,
        total: roomUnits.filter(unit => 
          selectedRoomType === "all" || unit.rooms.room_type === selectedRoomType
        ).length
      });
    }
    return days;
  };

  const filteredUnits = roomUnits.filter(unit => 
    selectedRoomType === "all" || unit.rooms.room_type === selectedRoomType
  );

  const roomTypes = [...new Set(roomUnits.map(unit => unit.rooms.room_type))];

  const availabilityData = getAvailabilityForNext7Days();

  if (loading) {
    return <div className="flex justify-center items-center h-64">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Room Availability Management</h2>
        <p className="text-muted-foreground">Monitor and manage room availability and status</p>
      </div>

      {/* Availability Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5" />
            7-Day Availability Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-4">
            <Select value={selectedRoomType} onValueChange={setSelectedRoomType}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Filter by room type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Room Types</SelectItem>
                {roomTypes.map(type => (
                  <SelectItem key={type} value={type}>{type}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <div className="grid grid-cols-7 gap-4">
            {availabilityData.map(({ date, available, total }) => (
              <Card key={date.toISOString()} className="text-center">
                <CardContent className="p-4">
                  <div className="text-sm font-medium mb-2">
                    {format(date, "EEE")}
                  </div>
                  <div className="text-xs text-muted-foreground mb-2">
                    {format(date, "MMM d")}
                  </div>
                  <div className="text-lg font-bold">
                    {available}/{total}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Available
                  </div>
                  <div className="mt-2">
                    <div 
                      className={`h-2 rounded-full ${
                        available === total ? 'bg-green-500' : 
                        available > total * 0.5 ? 'bg-yellow-500' : 'bg-red-500'
                      }`}
                      style={{ 
                        width: `${total > 0 ? (available / total) * 100 : 0}%`,
                        minWidth: total > 0 ? '10%' : '0%'
                      }}
                    />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Room Status Grid */}
      <Card>
        <CardHeader>
          <CardTitle>Current Room Status</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredUnits.map((unit) => (
              <Card key={unit.id} className="border-2">
                <CardContent className="p-4">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <div className="font-semibold">
                        {unit.rooms.room_number}-{unit.unit_number}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {unit.rooms.room_type}
                      </div>
                      <div className="text-sm font-medium">
                        ${unit.rooms.price_per_night}/night
                      </div>
                    </div>
                    <Badge 
                      variant={getStatusColor(unit.status)}
                      className="flex items-center gap-1"
                    >
                      {getStatusIcon(unit.status)}
                      {unit.status}
                    </Badge>
                  </div>
                  
                  <div className="space-y-2">
                    <Select 
                      value={unit.status} 
                      onValueChange={(value) => updateRoomStatus(unit.id, value)}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="available">Available</SelectItem>
                        <SelectItem value="occupied">Occupied</SelectItem>
                        <SelectItem value="cleaning">Cleaning</SelectItem>
                        <SelectItem value="maintenance">Maintenance</SelectItem>
                      </SelectContent>
                    </Select>
                    
                    {isUnitBookedOnDate(unit.id, selectedDate) && (
                      <div className="text-xs text-red-600 bg-red-50 p-2 rounded">
                        Booked on {format(selectedDate, "PP")}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Calendar View */}
      <Card>
        <CardHeader>
          <CardTitle>Calendar View</CardTitle>
        </CardHeader>
        <CardContent>
          <Calendar
            mode="single"
            selected={selectedDate}
            onSelect={(date) => date && setSelectedDate(date)}
            className="rounded-md border w-fit mx-auto"
          />
        </CardContent>
      </Card>
    </div>
  );
};

export default AvailabilityManagement;