import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { CreditCard, Clock } from "lucide-react";
import telebirrService from "@/services/telebirrService";

const TestPayment = () => {
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);
  const [formData, setFormData] = useState({
    title: "Test Hotel Booking",
    amount: 100
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'amount' ? parseFloat(value) || 0 : value
    }));
  };

  const handleTestPayment = async () => {
    if (!formData.title || !formData.amount || formData.amount <= 0) {
      toast({
        title: "Invalid Input",
        description: "Please provide valid title and amount",
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);

    try {
      console.log("Testing Telebirr payment:", formData);

      const paymentRequest = {
        title: formData.title,
        amount: formData.amount,
        redirectUrl: `${window.location.origin}/payment-success`,
      };

      const result = await telebirrService.createOrder(paymentRequest);

      if (result.success && result.checkoutUrl) {
        console.log("Test payment order created:", result);

        // Store test payment info
        localStorage.setItem('pendingPayment', JSON.stringify({
          merchantOrderId: result.merchantOrderId,
          prepayId: result.prepayId,
          bookingData: {
            test: true,
            title: formData.title,
            amount: formData.amount
          },
          timestamp: Date.now()
        }));

        toast({
          title: "Test Payment Created",
          description: `Order ID: ${result.merchantOrderId}`,
        });

        // Start payment flow
        telebirrService.startPayment(result.checkoutUrl);
      } else {
        throw new Error(result.error || 'Failed to create test payment');
      }
    } catch (error: any) {
      console.error("Test payment failed:", error);
      
      toast({
        title: "Test Payment Failed",
        description: error.message || "Failed to create test payment",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleQueryTest = async () => {
    const pendingPaymentStr = localStorage.getItem('pendingPayment');
    
    if (!pendingPaymentStr) {
      toast({
        title: "No Pending Payment",
        description: "No test payment found to query",
        variant: "destructive",
      });
      return;
    }

    try {
      const pendingPayment = JSON.parse(pendingPaymentStr);
      
      if (!pendingPayment.merchantOrderId) {
        throw new Error("No merchant order ID found");
      }

      const result = await telebirrService.queryOrder({
        merchantOrderId: pendingPayment.merchantOrderId
      });

      if (result.success && result.orderStatus) {
        toast({
          title: "Query Successful",
          description: `Status: ${result.orderStatus.trade_status}`,
        });
        
        console.log("Query result:", result.orderStatus);
      } else {
        throw new Error(result.error || 'Failed to query order');
      }
    } catch (error: any) {
      console.error("Query failed:", error);
      
      toast({
        title: "Query Failed",
        description: error.message || "Failed to query payment status",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      
      <main className="flex-1 py-8 mt-16 lg:mt-20">
        <div className="container max-w-md mx-auto px-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-center">Test Telebirr Payment</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="title">Payment Title</Label>
                  <Input
                    id="title"
                    name="title"
                    value={formData.title}
                    onChange={handleInputChange}
                    placeholder="Enter payment description"
                  />
                </div>
                
                <div>
                  <Label htmlFor="amount">Amount (ETB)</Label>
                  <Input
                    id="amount"
                    name="amount"
                    type="number"
                    min="1"
                    step="0.01"
                    value={formData.amount}
                    onChange={handleInputChange}
                    placeholder="Enter amount"
                  />
                </div>
              </div>

              <div className="space-y-3">
                <Button 
                  onClick={handleTestPayment}
                  disabled={isProcessing}
                  className="w-full bg-blue-600 hover:bg-blue-700"
                  size="lg"
                >
                  {isProcessing ? (
                    <>
                      <Clock className="h-4 w-4 mr-2 animate-spin" />
                      Creating Test Payment...
                    </>
                  ) : (
                    <>
                      <CreditCard className="h-4 w-4 mr-2" />
                      Test Telebirr Payment
                    </>
                  )}
                </Button>

                <Button 
                  onClick={handleQueryTest}
                  variant="outline"
                  className="w-full"
                >
                  Query Last Test Payment
                </Button>
              </div>

              <div className="text-center text-sm text-gray-600">
                <p>This is a test page for Telebirr payment integration.</p>
                <p>Use this to verify the payment flow works correctly.</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default TestPayment;