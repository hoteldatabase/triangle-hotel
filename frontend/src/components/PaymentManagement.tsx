import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { CreditCard, DollarSign, Plus, CheckCircle, Clock, X } from "lucide-react";
import { format } from "date-fns";

interface Payment {
  id: string;
  booking_id: string;
  amount: number;
  currency: string;
  payment_method: string;
  payment_reference: string;
  status: string;
  payment_date: string;
  created_at: string;
  bookings: {
    guest_name: string;
    guest_email: string;
    rooms: {
      room_number: string;
      room_type: string;
    };
    room_units: {
      unit_number: string;
    };
  };
}

interface Booking {
  id: string;
  guest_name: string;
  total_amount: number;
  rooms: {
    room_number: string;
    room_type: string;
  };
  room_units: {
    unit_number: string;
  };
}

const PaymentManagement = () => {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [pendingBookings, setPendingBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [chapaLoading, setChapaLoading] = useState(false);
  const [formData, setFormData] = useState({
    amount: "",
    payment_method: "chapa",
    payment_reference: ""
  });
  const { toast } = useToast();

  useEffect(() => {
    fetchPayments();
    fetchPendingBookings();
  }, []);

  const fetchPayments = async () => {
    try {
      const { data, error } = await supabase
        .from("payments")
        .select(`
          *,
          bookings (
            guest_name,
            guest_email,
            rooms (
              room_number,
              room_type
            ),
            room_units (
              unit_number
            )
          )
        `)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setPayments(data || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to fetch payments",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchPendingBookings = async () => {
    try {
      // Get bookings that don't have completed payments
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
        .eq("status", "confirmed")
        .order("created_at", { ascending: false });

      if (error) throw error;

      // Filter out bookings that already have completed payments
      const { data: completedPayments } = await supabase
        .from("payments")
        .select("booking_id")
        .eq("status", "completed");

      const completedBookingIds = completedPayments?.map(p => p.booking_id) || [];
      const pending = (data || []).filter(booking => !completedBookingIds.includes(booking.id));
      
      setPendingBookings(pending);
    } catch (error: any) {
      console.error("Failed to fetch pending bookings:", error);
    }
  };

  const initiateChapaPayment = async (booking: Booking) => {
    setChapaLoading(true);
    try {
      // In a real implementation, you would integrate with Chapa API
      // For demo purposes, we'll simulate a payment process
      
      const paymentData = {
        booking_id: booking.id,
        amount: booking.total_amount,
        currency: "ETB",
        payment_method: "chapa",
        payment_reference: `CHAPA_${Date.now()}`,
        status: "pending"
      };

      const { data, error } = await supabase
        .from("payments")
        .insert([paymentData])
        .select()
        .single();

      if (error) throw error;

      // Simulate Chapa payment process
      toast({
        title: "Payment Initiated",
        description: "Chapa payment has been initiated. Payment reference: " + paymentData.payment_reference,
      });

      // Auto-complete payment after 3 seconds (simulation)
      setTimeout(async () => {
        await supabase
          .from("payments")
          .update({ 
            status: "completed", 
            payment_date: new Date().toISOString() 
          })
          .eq("id", data.id);
        
        fetchPayments();
        fetchPendingBookings();
        
        toast({
          title: "Payment Completed",
          description: "Payment has been processed successfully via Chapa",
        });
      }, 3000);

      fetchPayments();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setChapaLoading(false);
    }
  };

  const recordManualPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBooking) return;

    try {
      const paymentData = {
        booking_id: selectedBooking.id,
        amount: parseFloat(formData.amount),
        currency: "ETB",
        payment_method: formData.payment_method,
        payment_reference: formData.payment_reference || `MANUAL_${Date.now()}`,
        status: "completed",
        payment_date: new Date().toISOString()
      };

      const { error } = await supabase
        .from("payments")
        .insert([paymentData]);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Payment recorded successfully",
      });

      setIsDialogOpen(false);
      setSelectedBooking(null);
      setFormData({
        amount: "",
        payment_method: "chapa",
        payment_reference: ""
      });
      
      fetchPayments();
      fetchPendingBookings();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed": return <CheckCircle className="h-4 w-4" />;
      case "pending": return <Clock className="h-4 w-4" />;
      case "failed": return <X className="h-4 w-4" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed": return "default";
      case "pending": return "secondary";
      case "failed": return "destructive";
      default: return "secondary";
    }
  };

  const totalRevenue = payments
    .filter(p => p.status === "completed")
    .reduce((sum, p) => sum + p.amount, 0);

  const pendingAmount = payments
    .filter(p => p.status === "pending")
    .reduce((sum, p) => sum + p.amount, 0);

  if (loading) {
    return <div className="flex justify-center items-center h-64">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Payment Management</h2>
        <p className="text-muted-foreground">Track payments and integrate with Chapa payment gateway</p>
      </div>

      {/* Payment Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <DollarSign className="h-4 w-4" />
              Total Revenue
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{totalRevenue.toLocaleString()} ETB</div>
            <p className="text-xs text-muted-foreground">Completed payments</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Pending Payments
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{pendingAmount.toLocaleString()} ETB</div>
            <p className="text-xs text-muted-foreground">Awaiting completion</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <CreditCard className="h-4 w-4" />
              Unpaid Bookings
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{pendingBookings.length}</div>
            <p className="text-xs text-muted-foreground">Require payment</p>
          </CardContent>
        </Card>
      </div>

      {/* Pending Payments */}
      <Card>
        <CardHeader>
          <CardTitle>Unpaid Bookings</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Guest Name</TableHead>
                  <TableHead>Room</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pendingBookings.map((booking) => (
                  <TableRow key={booking.id}>
                    <TableCell className="font-medium">{booking.guest_name}</TableCell>
                    <TableCell>
                      {booking.rooms?.room_number}-{booking.room_units?.unit_number} ({booking.rooms?.room_type})
                    </TableCell>
                    <TableCell>{booking.total_amount.toLocaleString()} ETB</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => initiateChapaPayment(booking)}
                          disabled={chapaLoading}
                          className="bg-blue-600 hover:bg-blue-700"
                        >
                          {chapaLoading ? "Processing..." : "Pay with Chapa"}
                        </Button>
                        <Dialog 
                          open={isDialogOpen && selectedBooking?.id === booking.id} 
                          onOpenChange={(open) => {
                            setIsDialogOpen(open);
                            if (open) {
                              setSelectedBooking(booking);
                              setFormData(prev => ({
                                ...prev,
                                amount: booking.total_amount.toString()
                              }));
                            } else {
                              setSelectedBooking(null);
                            }
                          }}
                        >
                          <DialogTrigger asChild>
                            <Button size="sm" variant="outline">Record Manual</Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Record Manual Payment</DialogTitle>
                            </DialogHeader>
                            <form onSubmit={recordManualPayment} className="space-y-4">
                              <div>
                                <Label htmlFor="amount">Amount (ETB)</Label>
                                <Input
                                  id="amount"
                                  type="number"
                                  step="0.01"
                                  value={formData.amount}
                                  onChange={(e) => setFormData(prev => ({...prev, amount: e.target.value}))}
                                  required
                                />
                              </div>
                              <div>
                                <Label htmlFor="method">Payment Method</Label>
                                <Select 
                                  value={formData.payment_method} 
                                  onValueChange={(value) => setFormData(prev => ({...prev, payment_method: value}))}
                                >
                                  <SelectTrigger>
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="cash">Cash</SelectItem>
                                    <SelectItem value="card">Credit/Debit Card</SelectItem>
                                    <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                                    <SelectItem value="chapa">Chapa</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                              <div>
                                <Label htmlFor="reference">Payment Reference (Optional)</Label>
                                <Input
                                  id="reference"
                                  value={formData.payment_reference}
                                  onChange={(e) => setFormData(prev => ({...prev, payment_reference: e.target.value}))}
                                  placeholder="Transaction ID, Receipt number, etc."
                                />
                              </div>
                              <Button type="submit" className="w-full">Record Payment</Button>
                            </form>
                          </DialogContent>
                        </Dialog>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {pendingBookings.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                All bookings have been paid
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Payment History */}
      <Card>
        <CardHeader>
          <CardTitle>Payment History</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Guest</TableHead>
                  <TableHead>Room</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((payment) => (
                  <TableRow key={payment.id}>
                    <TableCell>
                      {payment.payment_date 
                        ? format(new Date(payment.payment_date), "PP") 
                        : format(new Date(payment.created_at), "PP")
                      }
                    </TableCell>
                    <TableCell className="font-medium">
                      {payment.bookings?.guest_name}
                    </TableCell>
                    <TableCell>
                      {payment.bookings?.rooms?.room_number}-{payment.bookings?.room_units?.unit_number}
                      <div className="text-sm text-muted-foreground">
                        {payment.bookings?.rooms?.room_type}
                      </div>
                    </TableCell>
                    <TableCell>{payment.amount.toLocaleString()} {payment.currency}</TableCell>
                    <TableCell className="capitalize">{payment.payment_method.replace('_', ' ')}</TableCell>
                    <TableCell className="font-mono text-sm">{payment.payment_reference}</TableCell>
                    <TableCell>
                      <Badge 
                        variant={getStatusColor(payment.status)}
                        className="flex items-center gap-1 w-fit"
                      >
                        {getStatusIcon(payment.status)}
                        {payment.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default PaymentManagement;