import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle, Clock, Users, Phone, Mail } from "lucide-react";
import { format } from "date-fns";

interface Booking {
  id: string;
  room_id: string;
  room_unit_id: string;
  guest_name: string;
  guest_email: string;
  guest_phone: string;
  check_in_date: string;
  check_out_date: string;
  adults: number;
  children: number;
  total_amount: number;
  status: string;
  special_requests: string;
  created_at: string;
  rooms: {
    room_number: string;
    room_type: string;
  };
  room_units: {
    unit_number: string;
  };
}

interface CheckInOutManagementProps {
  userRole: string;
}

const CheckInOutManagement = ({ userRole }: CheckInOutManagementProps) => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    try {
      const { data, error } = await supabase
        .from("bookings")
        .select(`
          *,
          rooms (
            room_number,
            room_type
          ),
          room_units (
            unit_number
          )
        `)
        .in("status", ["confirmed", "checked_in"])
        .order("check_in_date");

      if (error) throw error;
      setBookings(data || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to fetch bookings",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCheckIn = async (bookingId: string, roomUnitId: string) => {
    try {
      // Update booking status
      const { error: bookingError } = await supabase
        .from("bookings")
        .update({ status: "checked_in" })
        .eq("id", bookingId);

      if (bookingError) throw bookingError;

      // Update room unit status
      const { error: unitError } = await supabase
        .from("room_units")
        .update({ status: "occupied" })
        .eq("id", roomUnitId);

      if (unitError) throw unitError;

      toast({
        title: "Success",
        description: "Guest checked in successfully",
      });

      fetchBookings();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleCheckOut = async (bookingId: string, roomUnitId: string) => {
    try {
      // Update booking status
      const { error: bookingError } = await supabase
        .from("bookings")
        .update({ status: "checked_out" })
        .eq("id", bookingId);

      if (bookingError) throw bookingError;

      // Update room unit status to cleaning
      const { error: unitError } = await supabase
        .from("room_units")
        .update({ status: "cleaning" })
        .eq("id", roomUnitId);

      if (unitError) throw unitError;

      toast({
        title: "Success",
        description: "Guest checked out successfully. Room marked for cleaning.",
      });

      fetchBookings();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const todaysCheckIns = bookings.filter(
    (b) =>
      new Date(b.check_in_date).toDateString() === new Date().toDateString() &&
      b.status === "confirmed"
  );

  const todaysCheckOuts = bookings.filter(
    (b) =>
      new Date(b.check_out_date).toDateString() === new Date().toDateString() &&
      b.status === "checked_in"
  );

  const currentGuests = bookings.filter((b) => b.status === "checked_in");

  if (loading) {
    return <div className="flex justify-center items-center h-64">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Check-In / Check-Out Management</h2>
        <p className="text-muted-foreground">Manage guest arrivals and departures</p>
      </div>

      <Tabs defaultValue="checkin" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="checkin">Today's Check-Ins</TabsTrigger>
          <TabsTrigger value="checkout">Today's Check-Outs</TabsTrigger>
          <TabsTrigger value="guests">Current Guests</TabsTrigger>
        </TabsList>

        <TabsContent value="checkin" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Today's Arrivals ({todaysCheckIns.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Guest Name</TableHead>
                      <TableHead>Room</TableHead>
                      <TableHead>Check-In Time</TableHead>
                      <TableHead>Guests</TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {todaysCheckIns.map((booking) => (
                      <TableRow key={booking.id}>
                        <TableCell className="font-medium">{booking.guest_name}</TableCell>
                        <TableCell>
                          <div>
                            <div className="font-medium">
                              {booking.rooms?.room_number}-{booking.room_units?.unit_number}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              {booking.rooms?.room_type}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>{format(new Date(booking.check_in_date), "PPP")}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Users className="h-4 w-4" />
                            {booking.adults + booking.children}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <div className="flex items-center gap-1 text-sm">
                              <Mail className="h-3 w-3" />
                              {booking.guest_email}
                            </div>
                            {booking.guest_phone && (
                              <div className="flex items-center gap-1 text-sm">
                                <Phone className="h-3 w-3" />
                                {booking.guest_phone}
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Button
                            size="sm"
                            onClick={() => handleCheckIn(booking.id, booking.room_unit_id)}
                          >
                            <CheckCircle className="h-4 w-4 mr-1" />
                            Check In
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {todaysCheckIns.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    No check-ins scheduled for today
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="checkout" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5" />
                Today's Departures ({todaysCheckOuts.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Guest Name</TableHead>
                      <TableHead>Room</TableHead>
                      <TableHead>Check-Out Time</TableHead>
                      <TableHead>Total Amount</TableHead>
                      <TableHead>Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {todaysCheckOuts.map((booking) => (
                      <TableRow key={booking.id}>
                        <TableCell className="font-medium">{booking.guest_name}</TableCell>
                        <TableCell>
                          <div>
                            <div className="font-medium">
                              {booking.rooms?.room_number}-{booking.room_units?.unit_number}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              {booking.rooms?.room_type}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>{format(new Date(booking.check_out_date), "PPP")}</TableCell>
                        <TableCell>${booking.total_amount}</TableCell>
                        <TableCell>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleCheckOut(booking.id, booking.room_unit_id)}
                          >
                            <CheckCircle className="h-4 w-4 mr-1" />
                            Check Out
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {todaysCheckOuts.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    No check-outs scheduled for today
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="guests" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Current Guests ({currentGuests.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Guest Name</TableHead>
                      <TableHead>Room</TableHead>
                      <TableHead>Check-In Date</TableHead>
                      <TableHead>Check-Out Date</TableHead>
                      <TableHead>Guests</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {currentGuests.map((booking) => (
                      <TableRow key={booking.id}>
                        <TableCell className="font-medium">{booking.guest_name}</TableCell>
                        <TableCell>
                          <div>
                            <div className="font-medium">
                              {booking.rooms?.room_number}-{booking.room_units?.unit_number}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              {booking.rooms?.room_type}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>{format(new Date(booking.check_in_date), "PP")}</TableCell>
                        <TableCell>{format(new Date(booking.check_out_date), "PP")}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Users className="h-4 w-4" />
                            {booking.adults + booking.children}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="default">Checked In</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {currentGuests.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    No guests currently checked in
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default CheckInOutManagement;