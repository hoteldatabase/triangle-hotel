import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle, Home, Receipt, Clock, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import telebirrService from "@/services/telebirrService";

const PaymentSuccess = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const [paymentStatus, setPaymentStatus] = useState<'verifying' | 'success' | 'failed' | 'pending'>('verifying');
  const [paymentDetails, setPaymentDetails] = useState<any>(null);

  useEffect(() => {
    // Scroll to top when component mounts
    window.scrollTo(0, 0);
    
    // Verify payment status when component mounts
    verifyPaymentStatus();
  }, []);

  const verifyPaymentStatus = async () => {
    try {
      // Get pending payment info from localStorage
      const pendingPaymentStr = localStorage.getItem('pendingPayment');
      
      if (!pendingPaymentStr) {
        setPaymentStatus('failed');
        return;
      }

      const pendingPayment = JSON.parse(pendingPaymentStr);
      
      if (!pendingPayment.merchantOrderId) {
        setPaymentStatus('failed');
        return;
      }

      // Query order status
      const result = await telebirrService.queryOrder({
        merchantOrderId: pendingPayment.merchantOrderId
      });

      if (result.success && result.orderStatus) {
        const status = result.orderStatus.trade_status;
        
        setPaymentDetails({
          ...result.orderStatus,
          bookingData: pendingPayment.bookingData
        });

        switch (status) {
          case 'Completed':
            setPaymentStatus('success');
            // Clear pending payment from localStorage
            localStorage.removeItem('pendingPayment');
            toast({
              title: "Payment Verified",
              description: "Your payment has been confirmed successfully.",
            });
            break;
          case 'Pending':
          case 'Paying':
            setPaymentStatus('pending');
            // Keep checking status
            setTimeout(verifyPaymentStatus, 5000); // Check again in 5 seconds
            break;
          case 'Failed':
          case 'Expired':
            setPaymentStatus('failed');
            break;
          default:
            setPaymentStatus('pending');
        }
      } else {
        setPaymentStatus('failed');
      }
    } catch (error) {
      console.error('Error verifying payment:', error);
      setPaymentStatus('failed');
    }
  };

  const getStatusIcon = () => {
    switch (paymentStatus) {
      case 'verifying':
        return <Clock className="h-16 w-16 mx-auto text-blue-500 animate-spin" />;
      case 'success':
        return <CheckCircle className="h-16 w-16 mx-auto text-green-500" />;
      case 'pending':
        return <Clock className="h-16 w-16 mx-auto text-yellow-500" />;
      case 'failed':
        return <AlertCircle className="h-16 w-16 mx-auto text-red-500" />;
      default:
        return <CheckCircle className="h-16 w-16 mx-auto text-green-500" />;
    }
  };

  const getStatusTitle = () => {
    switch (paymentStatus) {
      case 'verifying':
        return 'Verifying Payment...';
      case 'success':
        return 'Payment Successful!';
      case 'pending':
        return 'Payment Pending';
      case 'failed':
        return 'Payment Failed';
      default:
        return 'Payment Status';
    }
  };

  const getStatusMessage = () => {
    switch (paymentStatus) {
      case 'verifying':
        return 'Please wait while we verify your payment with Telebirr...';
      case 'success':
        return 'Your booking has been confirmed and payment processed successfully.';
      case 'pending':
        return 'Your payment is being processed. We will update you once it is confirmed.';
      case 'failed':
        return 'Your payment could not be processed. Please try again or contact support.';
      default:
        return '';
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      
      <main className="flex-1 py-8 mt-16 lg:mt-20">
        <div className="container max-w-md mx-auto px-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-center">{getStatusTitle()}</CardTitle>
            </CardHeader>
            <CardContent className="text-center space-y-6">
              {getStatusIcon()}
              
              <div className="space-y-2">
                <h3 className={`text-xl font-semibold ${
                  paymentStatus === 'success' ? 'text-green-700' :
                  paymentStatus === 'pending' ? 'text-yellow-700' :
                  paymentStatus === 'failed' ? 'text-red-700' :
                  'text-blue-700'
                }`}>
                  {paymentStatus === 'success' ? 'Thank You for Your Payment!' :
                   paymentStatus === 'pending' ? 'Payment Processing...' :
                   paymentStatus === 'failed' ? 'Payment Issue' :
                   'Verifying Payment...'}
                </h3>
                <p className="text-muted-foreground">
                  {getStatusMessage()}
                </p>
              </div>

              {paymentDetails && (
                <div className="bg-gray-50 p-4 rounded-lg space-y-2">
                  <p className="text-sm text-gray-600">
                    <strong>Order ID:</strong> {paymentDetails.merch_order_id}
                  </p>
                  {paymentDetails.payment_order_id && (
                    <p className="text-sm text-gray-600">
                      <strong>Payment ID:</strong> {paymentDetails.payment_order_id}
                    </p>
                  )}
                  <p className="text-sm text-gray-600">
                    <strong>Amount:</strong> {paymentDetails.total_amount} {paymentDetails.trans_currency}
                  </p>
                  {paymentDetails.trans_time && (
                    <p className="text-sm text-gray-600">
                      <strong>Transaction Time:</strong> {new Date(parseInt(paymentDetails.trans_time)).toLocaleString()}
                    </p>
                  )}
                </div>
              )}

              <div className="space-y-3">
                {paymentStatus === 'success' && (
                  <p className="text-sm text-muted-foreground">
                    You will receive a confirmation email shortly with your booking details.
                  </p>
                )}
                
                {paymentStatus === 'pending' && (
                  <Button 
                    onClick={verifyPaymentStatus}
                    variant="outline"
                    className="w-full"
                  >
                    <Clock className="h-4 w-4 mr-2" />
                    Check Status Again
                  </Button>
                )}
                
                <div className="flex flex-col space-y-2">
                  <Button 
                    onClick={() => navigate('/')}
                    className="w-full"
                  >
                    <Home className="h-4 w-4 mr-2" />
                    Return Home
                  </Button>
                  
                  {paymentStatus === 'success' && (
                    <Button 
                      variant="outline"
                      onClick={() => navigate('/dashboard')}
                      className="w-full"
                    >
                      <Receipt className="h-4 w-4 mr-2" />
                      View Bookings
                    </Button>
                  )}

                  {paymentStatus === 'failed' && (
                    <Button 
                      variant="outline"
                      onClick={() => navigate('/payment')}
                      className="w-full"
                    >
                      Try Payment Again
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default PaymentSuccess;
