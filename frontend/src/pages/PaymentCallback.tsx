import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle, XCircle, Loader2 } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const PaymentCallback = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const [status, setStatus] = useState<'loading' | 'success' | 'failed'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const handleCallback = async () => {
      try {
        // Get parameters from URL
        const transactionId = searchParams.get('transaction_id');
        const status = searchParams.get('status');
        const phoneNumber = searchParams.get('phone_number');

        if (!transactionId) {
          setStatus('failed');
          setMessage('Invalid callback: Missing transaction ID');
          return;
        }

        if (status === 'success') {
          // Simulate payment verification
          setTimeout(() => {
            setStatus('success');
            setMessage('Payment completed successfully!');
            
            toast({
              title: "Payment Successful",
              description: "Your payment has been processed successfully.",
            });

            // Redirect to success page after 3 seconds
            setTimeout(() => {
              navigate('/payment-success', { 
                state: { 
                  transactionId,
                  amount: 1000, // Mock amount
                } 
              });
            }, 3000);
          }, 2000);
        } else {
          setStatus('failed');
          setMessage('Payment was not completed');
        }
      } catch (error) {
        console.error('Payment callback error:', error);
        setStatus('failed');
        setMessage('An error occurred while processing the payment');
      }
    };

    handleCallback();
  }, [searchParams, navigate, toast]);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      
      <main className="flex-1 py-8 mt-16 lg:mt-20">
        <div className="container max-w-md mx-auto px-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-center">Payment Processing</CardTitle>
            </CardHeader>
            <CardContent className="text-center space-y-4">
              {status === 'loading' && (
                <>
                  <Loader2 className="h-12 w-12 animate-spin mx-auto text-blue-500" />
                  <p className="text-muted-foreground">Processing your payment...</p>
                </>
              )}

              {status === 'success' && (
                <>
                  <CheckCircle className="h-12 w-12 mx-auto text-green-500" />
                  <h3 className="text-lg font-semibold text-green-700">Payment Successful!</h3>
                  <p className="text-muted-foreground">{message}</p>
                  <p className="text-sm text-muted-foreground">Redirecting to confirmation page...</p>
                </>
              )}

              {status === 'failed' && (
                <>
                  <XCircle className="h-12 w-12 mx-auto text-red-500" />
                  <h3 className="text-lg font-semibold text-red-700">Payment Failed</h3>
                  <p className="text-muted-foreground">{message}</p>
                  <Button 
                    onClick={() => navigate('/rooms')}
                    className="w-full"
                  >
                    Return to Rooms
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default PaymentCallback;
