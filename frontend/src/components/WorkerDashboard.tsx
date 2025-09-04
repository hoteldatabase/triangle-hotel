import { useState } from "react";
import { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import RoomManagement from "@/components/RoomManagement";
import BookingManagement from "@/components/BookingManagement";
import { 
  Calendar, 
  Users, 
  ClipboardList, 
  MessageSquare, 
  LogOut,
  CheckCircle,
  Clock,
  AlertCircle,
  Home,
  UserCheck,
  Menu,
  Bed
} from "lucide-react";

interface Profile {
  id: string;
  user_id: string;
  email: string;
  full_name: string;
  role: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

interface WorkerDashboardProps {
  user: User;
  profile: Profile;
}

const WorkerDashboard = ({ user, profile }: WorkerDashboardProps) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  
  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'receptionist': return <UserCheck className="h-6 w-6 lg:h-8 lg:w-8 text-primary" />;
      case 'housekeeping': return <Home className="h-6 w-6 lg:h-8 lg:w-8 text-primary" />;
      case 'manager': return <Users className="h-6 w-6 lg:h-8 lg:w-8 text-primary" />;
      case 'support': return <MessageSquare className="h-6 w-6 lg:h-8 lg:w-8 text-primary" />;
      default: return <ClipboardList className="h-6 w-6 lg:h-8 lg:w-8 text-primary" />;
    }
  };

  const getRoleTitle = (role: string) => {
    switch (role) {
      case 'receptionist': return 'Receptionist Panel';
      case 'housekeeping': return 'Housekeeping Panel';
      case 'manager': return 'Manager Panel';
      case 'support': return 'Support Panel';
      default: return 'Worker Panel';
    }
  };

  const getNavigationItems = (role: string) => {
    const commonItems = [
      { icon: ClipboardList, label: 'Dashboard', value: 'dashboard' }
    ];

    switch (role) {
      case 'receptionist':
        return [
          ...commonItems,
          { icon: Bed, label: 'Rooms', value: 'rooms' },
          { icon: Calendar, label: 'Bookings', value: 'bookings' },
          { icon: UserCheck, label: 'Check-in/Check-out', value: 'checkin' },
          { icon: Users, label: 'Guest List', value: 'guests' },
          { icon: MessageSquare, label: 'Customer Support', value: 'support' }
        ];
      case 'housekeeping':
        return [
          ...commonItems,
          { icon: Home, label: 'Room Status', value: 'rooms' },
          { icon: ClipboardList, label: 'Cleaning Tasks', value: 'tasks' },
          { icon: AlertCircle, label: 'Maintenance Requests', value: 'maintenance' }
        ];
      case 'manager':
        return [
          ...commonItems,
          { icon: Calendar, label: 'Bookings', value: 'bookings' },
          { icon: Users, label: 'Staff Management', value: 'staff' },
          { icon: ClipboardList, label: 'Reports', value: 'reports' },
          { icon: MessageSquare, label: 'VIP Requests', value: 'vip' }
        ];
      case 'support':
        return [
          ...commonItems,
          { icon: MessageSquare, label: 'Customer Queries', value: 'queries' },
          { icon: Users, label: 'Guest Assistance', value: 'assistance' },
          { icon: AlertCircle, label: 'Refund Requests', value: 'refunds' }
        ];
      default:
        return commonItems;
    }
  };

  const navigationItems = getNavigationItems(profile.role);

  const Sidebar = ({ className = "" }: { className?: string }) => (
    <div className={`bg-card border-r border-border ${className}`}>
      <div className="p-4 lg:p-6">
        <div className="flex items-center gap-2 mb-6 lg:mb-8">
          {getRoleIcon(profile.role)}
          <div>
            <h1 className="text-base lg:text-lg font-semibold">{getRoleTitle(profile.role)}</h1>
            <p className="text-xs lg:text-sm text-muted-foreground truncate">{profile.full_name}</p>
            <Badge variant="secondary" className="text-xs mt-1">
              {profile.role}
            </Badge>
          </div>
        </div>
        
        <nav className="space-y-1 lg:space-y-2">
          {navigationItems.map((item) => (
            <Button key={item.value} variant="ghost" className="w-full justify-start text-sm">
              <item.icon className="mr-2 h-4 w-4" />
              <span className="truncate">{item.label}</span>
            </Button>
          ))}
        </nav>
      </div>
      
      <div className="absolute bottom-4 left-4 right-4">
        <Button variant="outline" className="w-full text-sm" onClick={handleSignOut}>
          <LogOut className="mr-2 h-4 w-4" />
          Sign Out
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-background">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block w-64">
        <Sidebar className="h-full relative" />
      </div>

      {/* Mobile Sidebar */}
      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetContent side="left" className="p-0 w-80 max-w-[85vw]">
          <Sidebar className="h-full relative" />
        </SheetContent>
      </Sheet>

      {/* Main Content */}
      <div className="flex-1 overflow-auto">
        {/* Mobile Header */}
        <div className="lg:hidden flex items-center justify-between p-4 border-b bg-card sticky top-0 z-10">
          <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(true)}>
            <Menu className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            {getRoleIcon(profile.role)}
            <span className="font-semibold text-sm">{getRoleTitle(profile.role)}</span>
          </div>
          <div className="w-9" /> {/* Spacer for centering */}
        </div>

        <div className="p-3 lg:p-6">
          <div className="mb-4 lg:mb-6">
            <h1 className="text-xl lg:text-3xl font-bold">Welcome, {profile.full_name}</h1>
            <p className="text-sm lg:text-base text-muted-foreground">Your {profile.role} dashboard</p>
          </div>

          <Tabs defaultValue="dashboard" className="space-y-4 lg:space-y-6">
            <TabsList className="grid w-full grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 text-xs lg:text-sm overflow-x-auto h-auto p-1">
              {navigationItems.map((item) => (
                <TabsTrigger key={item.value} value={item.value} className="text-xs lg:text-sm whitespace-nowrap">
                  <span className="hidden sm:inline">{item.label}</span>
                  <item.icon className="sm:hidden h-4 w-4" />
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="dashboard" className="space-y-4 lg:space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
                {profile.role === 'receptionist' && (
                  <>
                    <Card className="animate-fade-in">
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs lg:text-sm font-medium">Today's Check-ins</CardTitle>
                        <UserCheck className="h-4 w-4 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-xl lg:text-2xl font-bold">8</div>
                        <p className="text-xs text-muted-foreground">5 completed, 3 pending</p>
                      </CardContent>
                    </Card>
                    
                    <Card className="animate-fade-in [animation-delay:100ms]">
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs lg:text-sm font-medium">Today's Check-outs</CardTitle>
                        <Clock className="h-4 w-4 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-xl lg:text-2xl font-bold">6</div>
                        <p className="text-xs text-muted-foreground">All completed</p>
                      </CardContent>
                    </Card>
                    
                    <Card className="animate-fade-in [animation-delay:200ms]">
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs lg:text-sm font-medium">Pending Inquiries</CardTitle>
                        <MessageSquare className="h-4 w-4 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-xl lg:text-2xl font-bold">3</div>
                        <p className="text-xs text-muted-foreground">Awaiting response</p>
                      </CardContent>
                    </Card>
                  </>
                )}

                {profile.role === 'housekeeping' && (
                  <>
                    <Card className="animate-fade-in">
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs lg:text-sm font-medium">Rooms to Clean</CardTitle>
                        <Home className="h-4 w-4 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-xl lg:text-2xl font-bold">12</div>
                        <p className="text-xs text-muted-foreground">4 completed, 8 pending</p>
                      </CardContent>
                    </Card>
                    
                    <Card className="animate-fade-in [animation-delay:100ms]">
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs lg:text-sm font-medium">Maintenance Reports</CardTitle>
                        <AlertCircle className="h-4 w-4 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-xl lg:text-2xl font-bold">2</div>
                        <p className="text-xs text-muted-foreground">Reported today</p>
                      </CardContent>
                    </Card>
                    
                    <Card className="animate-fade-in [animation-delay:200ms]">
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs lg:text-sm font-medium">Completed Tasks</CardTitle>
                        <CheckCircle className="h-4 w-4 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-xl lg:text-2xl font-bold">15</div>
                        <p className="text-xs text-muted-foreground">This week</p>
                      </CardContent>
                    </Card>
                  </>
                )}

                {profile.role === 'manager' && (
                  <>
                    <Card className="animate-fade-in">
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs lg:text-sm font-medium">Active Bookings</CardTitle>
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-xl lg:text-2xl font-bold">24</div>
                        <p className="text-xs text-muted-foreground">Current reservations</p>
                      </CardContent>
                    </Card>
                    
                    <Card className="animate-fade-in [animation-delay:100ms]">
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs lg:text-sm font-medium">Staff Members</CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-xl lg:text-2xl font-bold">8</div>
                        <p className="text-xs text-muted-foreground">Active team</p>
                      </CardContent>
                    </Card>
                    
                    <Card className="animate-fade-in [animation-delay:200ms]">
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs lg:text-sm font-medium">VIP Requests</CardTitle>
                        <MessageSquare className="h-4 w-4 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-xl lg:text-2xl font-bold">3</div>
                        <p className="text-xs text-muted-foreground">Pending approval</p>
                      </CardContent>
                    </Card>
                  </>
                )}

                {profile.role === 'support' && (
                  <>
                    <Card className="animate-fade-in">
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs lg:text-sm font-medium">Open Tickets</CardTitle>
                        <MessageSquare className="h-4 w-4 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-xl lg:text-2xl font-bold">7</div>
                        <p className="text-xs text-muted-foreground">Awaiting response</p>
                      </CardContent>
                    </Card>
                    
                    <Card className="animate-fade-in [animation-delay:100ms]">
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs lg:text-sm font-medium">Resolved Today</CardTitle>
                        <CheckCircle className="h-4 w-4 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-xl lg:text-2xl font-bold">12</div>
                        <p className="text-xs text-muted-foreground">Issues resolved</p>
                      </CardContent>
                    </Card>
                    
                    <Card className="animate-fade-in [animation-delay:200ms]">
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs lg:text-sm font-medium">Avg Response Time</CardTitle>
                        <Clock className="h-4 w-4 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-xl lg:text-2xl font-bold">15m</div>
                        <p className="text-xs text-muted-foreground">Average time</p>
                      </CardContent>
                    </Card>
                  </>
                )}
              </div>
            </TabsContent>

            {/* Room Management Tab */}
            <TabsContent value="rooms" className="space-y-6">
              <RoomManagement userRole="receptionist" />
            </TabsContent>

            {/* Booking Management Tab */}
            <TabsContent value="bookings" className="space-y-6">
              <BookingManagement userRole="receptionist" />
            </TabsContent>

            {/* Additional tab contents based on role */}
            {navigationItems.slice(3).map((item) => (
              <TabsContent key={item.value} value={item.value}>
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg lg:text-xl">{item.label}</CardTitle>
                    <CardDescription>
                      {item.label} features will be implemented based on your role requirements
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground">
                      {item.label} functionality coming soon...
                    </p>
                  </CardContent>
                </Card>
              </TabsContent>
            ))}
          </Tabs>
        </div>
      </div>
    </div>
  );
};

export default WorkerDashboard;