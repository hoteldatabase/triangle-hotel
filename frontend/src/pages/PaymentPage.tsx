import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { CreditCard, Clock, CheckCircle, AlertCircle } from "lucide-react";
import telebirrService from "@/services/telebirrService";

const PaymentPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const [bookingData, setBookingData] = useState<any>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<'idle' | 'processing' | 'success' | 'error'>('idle');

  useEffect(() => {
    console.log("PaymentPage mounted");
    console.log("Location state:", location.state);
    
    if (location.state?.bookingData) {
      setBookingData(location.state.bookingData);
    } else {
      console.log("No booking data, redirecting to rooms");
      navigate('/rooms');
    }
  }, [location.state, navigate]);

  const calculateTotal = () => {
    if (!bookingData) return 0;
    
    const roomPrice = bookingData.room?.price_per_night || 0;
    const nights = bookingData.dates ? 
      Math.ceil((new Date(bookingData.dates.checkOut).getTime() - new Date(bookingData.dates.checkIn).getTime()) / (1000 * 60 * 60 * 24)) : 1;
    
    return roomPrice * nights;
  };

  const initiateTelebirrPayment = async () => {
    if (!bookingData) return;
    
    setIsProcessing(true);
    setPaymentStatus('processing');
    
    try {
      const totalAmount = calculateTotal();
      // Sanitize title to avoid disallowed characters by Telebirr
      const rawTitle = `Triangle Hotel Room ${bookingData.room?.room_number || 'N/A'}`;
      const title = rawTitle.replace(/[~`!#$%^*()\-+=|\/<>?;:\"\[\]{}\\&]/g, ' ').replace(/\s+/g, ' ').trim();
      
      console.log("Initiating Telebirr payment:", { title, amount: totalAmount });
      
      const paymentRequest = {
        title,
        amount: totalAmount,
        redirectUrl: `${window.location.origin}/payment-success`,
        notifyUrl: undefined // Use default from backend config
      };

      const result = await telebirrService.createOrder(paymentRequest);
      
      if (result.success && result.checkoutUrl) {
        console.log("Payment order created, redirecting to Telebirr:", result.checkoutUrl);
        
        // Store order info for later verification
        localStorage.setItem('pendingPayment', JSON.stringify({
          merchantOrderId: result.merchantOrderId,
          prepayId: result.prepayId,
          bookingData: bookingData,
          timestamp: Date.now()
        }));
        
        toast({
          title: "Payment Initiated",
          description: "Redirecting to Telebirr for payment completion",
        });
        
        // Start payment flow
        telebirrService.startPayment(result.checkoutUrl);
        
        setPaymentStatus('success');
      } else {
        throw new Error(result.error || 'Failed to create payment order');
      }
    } catch (error: any) {
      console.error("Payment initiation failed:", error);
      setPaymentStatus('error');
      
      toast({
        title: "Payment Failed",
        description: error.message || "Failed to initiate payment. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const getStatusIcon = () => {
    switch (paymentStatus) {
      case 'processing': return <Clock className="h-5 w-5 animate-spin" />;
      case 'success': return <CheckCircle className="h-5 w-5 text-green-600" />;
      case 'error': return <AlertCircle className="h-5 w-5 text-red-600" />;
      default: return <CreditCard className="h-5 w-5" />;
    }
  };

  const getStatusText = () => {
    switch (paymentStatus) {
      case 'processing': return 'Processing Payment...';
      case 'success': return 'Payment Initiated Successfully';
      case 'error': return 'Payment Failed';
      default: return 'Ready to Pay';
    }
  };

  if (!bookingData) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center mt-16">
          <div className="text-center">
            <p>Loading booking information...</p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const totalAmount = calculateTotal();

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      
      <main className="flex-1 py-8 mt-16 lg:mt-20">
        <div className="container max-w-4xl mx-auto px-4">
          <Button
            variant="ghost"
            onClick={() => navigate('/rooms')}
            className="mb-6"
          >
            ← Back to Rooms
          </Button>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Booking Summary */}
            <Card>
              <CardHeader>
                <CardTitle>Booking Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h4 className="font-semibold">Room Details</h4>
                  <p className="text-sm text-gray-600">
                    {bookingData.room?.room_type || 'Standard Room'} - Room {bookingData.room?.room_number || 'N/A'}
                  </p>
                  <p className="text-sm text-gray-600">
                    {bookingData.room?.price_per_night || 0} ETB per night
                  </p>
                </div>

                <div>
                  <h4 className="font-semibold">Guest Information</h4>
                  <p className="text-sm text-gray-600">{bookingData.guestInfo?.name || 'N/A'}</p>
                  <p className="text-sm text-gray-600">{bookingData.guestInfo?.email || 'N/A'}</p>
                  <p className="text-sm text-gray-600">{bookingData.guestInfo?.phone || 'N/A'}</p>
                </div>

                <div>
                  <h4 className="font-semibold">Stay Duration</h4>
                  <p className="text-sm text-gray-600">
                    Check-in: {bookingData.dates?.checkIn ? new Date(bookingData.dates.checkIn).toLocaleDateString() : 'N/A'}
                  </p>
                  <p className="text-sm text-gray-600">
                    Check-out: {bookingData.dates?.checkOut ? new Date(bookingData.dates.checkOut).toLocaleDateString() : 'N/A'}
                  </p>
                  <p className="text-sm text-gray-600">
                    Guests: {bookingData.guests || 1} adults, {bookingData.guestInfo?.children || 0} children
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Payment Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  {getStatusIcon()}
                  Payment
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>Room Rate</span>
                    <span>{bookingData.room?.price_per_night || 0} ETB</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Nights</span>
                    <span>
                      {bookingData.dates ? 
                        Math.ceil((new Date(bookingData.dates.checkOut).getTime() - new Date(bookingData.dates.checkIn).getTime()) / (1000 * 60 * 60 * 24)) : 1
                      }
                    </span>
                  </div>
                  <div className="border-t pt-2">
                    <div className="flex justify-between font-bold text-lg">
                      <span>Total Amount</span>
                      <span>{totalAmount} ETB</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="text-center">
                    <Badge variant="outline" className="mb-2">
                      Powered by Telebirr
                    </Badge>
                    <p className="text-sm text-gray-600">
                      Secure payment processing by Ethio Telecom
                    </p>
                  </div>

                  <Button 
                    onClick={initiateTelebirrPayment}
                    disabled={isProcessing || paymentStatus === 'processing'}
                    className="w-full bg-blue-600 hover:bg-blue-700"
                    size="lg"
                  >
                    {isProcessing ? (
                      <>
                        <Clock className="h-4 w-4 mr-2 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <CreditCard className="h-4 w-4 mr-2" />
                        Pay with Telebirr
                      </>
                    )}
                  </Button>

                  {paymentStatus === 'success' && (
                    <div className="text-center space-y-2">
                      <p className="text-sm text-green-600">
                        Payment window opened. Complete payment in the new tab.
                      </p>
                      <Button 
                        variant="outline" 
                        onClick={() => navigate('/payment-success')}
                        className="w-full"
                      >
                        I've Completed Payment
                      </Button>
                    </div>
                  )}

                  {paymentStatus === 'error' && (
                    <Button 
                      variant="outline" 
                      onClick={() => setPaymentStatus('idle')}
                      className="w-full"
                    >
                      Try Again
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default PaymentPage;
