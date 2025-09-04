import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { 
  BarChart3, 
  CalendarIcon, 
  Download, 
  TrendingUp, 
  Users, 
  DollarSign,
  Bed,
  Clock
} from "lucide-react";
import { format, subDays, startOfMonth, endOfMonth, subMonths } from "date-fns";
import { cn } from "@/lib/utils";

interface ReportData {
  totalBookings: number;
  totalRevenue: number;
  occupancyRate: number;
  averageStayDuration: number;
  roomTypeStats: { [key: string]: number };
  monthlyRevenue: { month: string; revenue: number }[];
  topGuests: { guest_name: string; total_bookings: number; total_spent: number }[];
}

const ReportsManagement = () => {
  const [reportData, setReportData] = useState<ReportData>({
    totalBookings: 0,
    totalRevenue: 0,
    occupancyRate: 0,
    averageStayDuration: 0,
    roomTypeStats: {},
    monthlyRevenue: [],
    topGuests: []
  });
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState("thisMonth");
  const [customStartDate, setCustomStartDate] = useState<Date>();
  const [customEndDate, setCustomEndDate] = useState<Date>();
  const { toast } = useToast();

  useEffect(() => {
    fetchReportData();
  }, [selectedPeriod, customStartDate, customEndDate]);

  const getDateRange = () => {
    const now = new Date();
    
    switch (selectedPeriod) {
      case "today":
        return { start: now, end: now };
      case "thisWeek":
        return { start: subDays(now, 7), end: now };
      case "thisMonth":
        return { start: startOfMonth(now), end: endOfMonth(now) };
      case "lastMonth":
        const lastMonth = subMonths(now, 1);
        return { start: startOfMonth(lastMonth), end: endOfMonth(lastMonth) };
      case "custom":
        return { 
          start: customStartDate || subDays(now, 30), 
          end: customEndDate || now 
        };
      default:
        return { start: startOfMonth(now), end: endOfMonth(now) };
    }
  };

  const fetchReportData = async () => {
    setLoading(true);
    try {
      const { start, end } = getDateRange();
      const startDate = format(start, 'yyyy-MM-dd');
      const endDate = format(end, 'yyyy-MM-dd');

      // Fetch bookings data
      const { data: bookings, error: bookingsError } = await supabase
        .from("bookings")
        .select(`
          *,
          rooms (
            room_type,
            price_per_night
          )
        `)
        .gte("created_at", startDate)
        .lte("created_at", endDate + ' 23:59:59')
        .neq("status", "cancelled");

      if (bookingsError) throw bookingsError;

      // Fetch payments data
      const { data: payments, error: paymentsError } = await supabase
        .from("payments")
        .select("*")
        .eq("status", "completed")
        .gte("created_at", startDate)
        .lte("created_at", endDate + ' 23:59:59');

      if (paymentsError) throw paymentsError;

      // Fetch room units for occupancy calculation
      const { data: roomUnits, error: unitsError } = await supabase
        .from("room_units")
        .select("*");

      if (unitsError) throw unitsError;

      // Calculate metrics
      const totalBookings = bookings?.length || 0;
      const totalRevenue = payments?.reduce((sum, p) => sum + p.amount, 0) || 0;
      
      // Calculate occupancy rate
      const totalRoomNights = (roomUnits?.length || 0) * Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
      const bookedNights = bookings?.reduce((sum, b) => {
        const checkIn = new Date(b.check_in_date);
        const checkOut = new Date(b.check_out_date);
        return sum + Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));
      }, 0) || 0;
      const occupancyRate = totalRoomNights > 0 ? (bookedNights / totalRoomNights) * 100 : 0;

      // Calculate average stay duration
      const averageStayDuration = bookings?.length > 0 ? bookedNights / bookings.length : 0;

      // Room type statistics
      const roomTypeStats: { [key: string]: number } = {};
      bookings?.forEach(booking => {
        const roomType = booking.rooms?.room_type || 'Unknown';
        roomTypeStats[roomType] = (roomTypeStats[roomType] || 0) + 1;
      });

      // Monthly revenue (last 6 months)
      const monthlyRevenue = [];
      for (let i = 5; i >= 0; i--) {
        const monthStart = startOfMonth(subMonths(new Date(), i));
        const monthEnd = endOfMonth(subMonths(new Date(), i));
        
        const { data: monthPayments } = await supabase
          .from("payments")
          .select("amount")
          .eq("status", "completed")
          .gte("created_at", format(monthStart, 'yyyy-MM-dd'))
          .lte("created_at", format(monthEnd, 'yyyy-MM-dd') + ' 23:59:59');

        const revenue = monthPayments?.reduce((sum, p) => sum + p.amount, 0) || 0;
        monthlyRevenue.push({
          month: format(monthStart, 'MMM yyyy'),
          revenue
        });
      }

      // Top guests
      const guestStats: { [key: string]: { bookings: number; spent: number } } = {};
      bookings?.forEach(booking => {
        const guestName = booking.guest_name;
        if (!guestStats[guestName]) {
          guestStats[guestName] = { bookings: 0, spent: 0 };
        }
        guestStats[guestName].bookings += 1;
        guestStats[guestName].spent += booking.total_amount;
      });

      const topGuests = Object.entries(guestStats)
        .map(([guest_name, stats]) => ({
          guest_name,
          total_bookings: stats.bookings,
          total_spent: stats.spent
        }))
        .sort((a, b) => b.total_spent - a.total_spent)
        .slice(0, 10);

      setReportData({
        totalBookings,
        totalRevenue,
        occupancyRate,
        averageStayDuration,
        roomTypeStats,
        monthlyRevenue,
        topGuests
      });

    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to fetch report data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const exportReport = () => {
    const { start, end } = getDateRange();
    const daysDiff = (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24);
    const averageDailyRate = reportData.totalRevenue / daysDiff;
    
    const reportContent = `
Triangle Hotel Management Report
Generated on: ${format(new Date(), 'yyyy-MM-dd HH:mm:ss')}
Report Period: ${format(start, 'yyyy-MM-dd')} to ${format(end, 'yyyy-MM-dd')}

=== SUMMARY ===
Total Revenue: $${reportData.totalRevenue.toLocaleString()}
Total Bookings: ${reportData.totalBookings}
Average Daily Rate: $${averageDailyRate.toFixed(2)}
Occupancy Rate: ${reportData.occupancyRate.toFixed(1)}%

=== DETAILED BREAKDOWN ===
${Object.entries(reportData.roomTypeStats)
  .map(([type, count]) => `- ${type}: ${count} bookings`)
  .join('\n')}

Top Guests:
${reportData.topGuests
  .map(guest => `- ${guest.guest_name}: ${guest.total_bookings} bookings, ${guest.total_spent.toLocaleString()} ETB`)
  .join('\n')}

=== RECOMMENDATIONS ===
- ${reportData.occupancyRate < 80 ? "Increase marketing efforts to attract more guests." : "Excellent occupancy rate. No immediate action needed."}
- ${reportData.averageStayDuration < 2 ? "Consider offering shorter stay options or promotions." : "Average stay duration is good. No immediate action needed."}
    `;

    const blob = new Blob([reportContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
            a.download = `triangle-hotel-report-${format(start, 'yyyy-MM-dd')}-to-${format(end, 'yyyy-MM-dd')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return <div className="flex justify-center items-center h-64">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Reports & Analytics</h2>
          <p className="text-muted-foreground">Business intelligence and performance metrics</p>
        </div>
        <Button onClick={exportReport} className="flex items-center gap-2">
          <Download className="h-4 w-4" />
          Export Report
        </Button>
      </div>

      {/* Period Selection */}
      <Card>
        <CardHeader>
          <CardTitle>Report Period</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4 items-center">
            <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="thisWeek">This Week</SelectItem>
                <SelectItem value="thisMonth">This Month</SelectItem>
                <SelectItem value="lastMonth">Last Month</SelectItem>
                <SelectItem value="custom">Custom Period</SelectItem>
              </SelectContent>
            </Select>

            {selectedPeriod === "custom" && (
              <div className="flex gap-2 items-center">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "justify-start text-left font-normal",
                        !customStartDate && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {customStartDate ? format(customStartDate, "PP") : "Start date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={customStartDate}
                      onSelect={setCustomStartDate}
                      initialFocus
                      className="pointer-events-auto"
                    />
                  </PopoverContent>
                </Popover>

                <span>to</span>

                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "justify-start text-left font-normal",
                        !customEndDate && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {customEndDate ? format(customEndDate, "PP") : "End date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={customEndDate}
                      onSelect={setCustomEndDate}
                      initialFocus
                      className="pointer-events-auto"
                    />
                  </PopoverContent>
                </Popover>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Total Bookings
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{reportData.totalBookings}</div>
            <p className="text-xs text-muted-foreground">Confirmed reservations</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <DollarSign className="h-4 w-4" />
              Total Revenue
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {reportData.totalRevenue.toLocaleString()} ETB
            </div>
            <p className="text-xs text-muted-foreground">Completed payments</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Bed className="h-4 w-4" />
              Occupancy Rate
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {reportData.occupancyRate.toFixed(1)}%
            </div>
            <p className="text-xs text-muted-foreground">Room utilization</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Avg. Stay Duration
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">
              {reportData.averageStayDuration.toFixed(1)}
            </div>
            <p className="text-xs text-muted-foreground">Nights per booking</p>
          </CardContent>
        </Card>
      </div>

      {/* Room Type Statistics */}
      <Card>
        <CardHeader>
          <CardTitle>Bookings by Room Type</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Object.entries(reportData.roomTypeStats).map(([type, count]) => (
              <div key={type} className="text-center p-4 bg-muted/50 rounded-lg">
                <div className="text-2xl font-bold">{count}</div>
                <div className="text-sm text-muted-foreground">{type}</div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Monthly Revenue Trend */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Revenue Trend (Last 6 Months)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {reportData.monthlyRevenue.map((month, index) => {
              const maxRevenue = Math.max(...reportData.monthlyRevenue.map(m => m.revenue));
              const width = maxRevenue > 0 ? (month.revenue / maxRevenue) * 100 : 0;
              
              return (
                <div key={month.month} className="flex items-center gap-4">
                  <div className="w-20 text-sm font-medium">{month.month}</div>
                  <div className="flex-1 bg-muted/50 rounded-full h-6 relative">
                    <div 
                      className="bg-blue-600 h-full rounded-full transition-all duration-300"
                      style={{ width: `${width}%` }}
                    />
                    <div className="absolute inset-0 flex items-center px-2 text-xs font-medium text-white">
                      {month.revenue.toLocaleString()} ETB
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Top Guests */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Top Guests
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {reportData.topGuests.slice(0, 5).map((guest, index) => (
              <div key={guest.guest_name} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                <div className="flex items-center gap-3">
                  <Badge variant="outline" className="w-8 h-8 rounded-full flex items-center justify-center">
                    {index + 1}
                  </Badge>
                  <div>
                    <div className="font-medium">{guest.guest_name}</div>
                    <div className="text-sm text-muted-foreground">
                      {guest.total_bookings} bookings
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-semibold">{guest.total_spent.toLocaleString()} ETB</div>
                  <div className="text-sm text-muted-foreground">Total spent</div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ReportsManagement;