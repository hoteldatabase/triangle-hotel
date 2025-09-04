import { useState, useEffect } from "react";
import { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import RoomManagement from "@/components/RoomManagement";
import BookingManagement from "@/components/BookingManagement";
import CheckInOutManagement from "@/components/CheckInOutManagement";
import AvailabilityManagement from "@/components/AvailabilityManagement";
import PaymentManagement from "@/components/PaymentManagement";
import ReportsManagement from "@/components/ReportsManagement";
import ThemeToggle from "@/components/ThemeToggle";
import { 
  Users, 
  Hotel, 
  Calendar, 
  CreditCard, 
  Settings, 
  BarChart3, 
  LogOut,
  Plus,
  Edit,
  Trash2,
  Shield,
  Menu,
  Bed,
  CheckSquare,
  MapPin
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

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

interface AdminDashboardProps {
  user: User;
  profile: Profile;
}

const AdminDashboard = ({ user, profile }: AdminDashboardProps) => {
  const [allUsers, setAllUsers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(false);
  const [showAddUser, setShowAddUser] = useState(false);
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserName, setNewUserName] = useState("");
  const [newUserPassword, setNewUserPassword] = useState("");
  const [newUserRole, setNewUserRole] = useState("receptionist");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dashboardStats, setDashboardStats] = useState({
    totalRooms: 0,
    activeBookings: 0,
    monthlyRevenue: 0,
    staffMembers: 0,
    todayCheckIns: 0,
    todayCheckOuts: 0,
    occupancyRate: 0
  });

  const { toast } = useToast();

  useEffect(() => {
    fetchAllUsers();
    fetchDashboardStats();
  }, []);

  const fetchAllUsers = async () => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setAllUsers(data || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to fetch users",
        variant: "destructive",
      });
    }
  };

  const fetchDashboardStats = async () => {
    try {
      // Fetch room units
      const { data: roomUnits } = await supabase.from("room_units").select("*");
      
      // Fetch active bookings
      const { data: bookings } = await supabase
        .from("bookings")
        .select("*")
        .in("status", ["confirmed", "checked_in"]);
      
      // Fetch payments for this month
      const thisMonth = new Date();
      thisMonth.setDate(1);
      const { data: payments } = await supabase
        .from("payments")
        .select("amount")
        .eq("status", "completed")
        .gte("created_at", thisMonth.toISOString());
      
      // Today's check-ins and check-outs
      const today = new Date().toISOString().split('T')[0];
      const { data: todayCheckIns } = await supabase
        .from("bookings")
        .select("*")
        .eq("check_in_date", today)
        .eq("status", "confirmed");
      
      const { data: todayCheckOuts } = await supabase
        .from("bookings")
        .select("*")
        .eq("check_out_date", today)
        .eq("status", "checked_in");

      const totalUnits = roomUnits?.length || 0;
      const occupiedUnits = roomUnits?.filter(unit => unit.status === "occupied").length || 0;
      const occupancyRate = totalUnits > 0 ? (occupiedUnits / totalUnits) * 100 : 0;

      setDashboardStats({
        totalRooms: totalUnits,
        activeBookings: bookings?.length || 0,
        monthlyRevenue: payments?.reduce((sum, p) => sum + p.amount, 0) || 0,
        staffMembers: allUsers.length,
        todayCheckIns: todayCheckIns?.length || 0,
        todayCheckOuts: todayCheckOuts?.length || 0,
        occupancyRate
      });
    } catch (error) {
      console.error("Failed to fetch dashboard stats:", error);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Check if user already exists
      const { data: existingUser } = await supabase
        .from("profiles")
        .select("email")
        .eq("email", newUserEmail)
        .single();

      if (existingUser) {
        throw new Error("A user with this email already exists.");
      }

      // Create the user account using Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: newUserEmail,
        password: newUserPassword,
        options: {
          data: {
            full_name: newUserName,
            role: newUserRole,
          },
          emailRedirectTo: `${window.location.origin}/dashboard`,
        },
      });

      if (authError) throw authError;

      if (authData.user) {
        toast({
          title: "User Account Created Successfully!",
          description: `Account created for ${newUserName} (${newUserEmail}) with role: ${newUserRole}. The user can now sign in with their email and password.`,
        });

        setNewUserEmail("");
        setNewUserName("");
        setNewUserPassword("");
        setNewUserRole("receptionist");
        setShowAddUser(false);
        fetchAllUsers();
        fetchDashboardStats();
      }
    } catch (error: any) {
      if (error.message.includes("No rows found")) {
        // User doesn't exist, which is what we want - create account
        try {
          const { data: authData, error: authError } = await supabase.auth.signUp({
            email: newUserEmail,
            password: newUserPassword,
            options: {
              data: {
                full_name: newUserName,
                role: newUserRole,
              },
              emailRedirectTo: `${window.location.origin}/dashboard`,
            },
          });

          if (authError) throw authError;

          if (authData.user) {
            toast({
              title: "User Account Created Successfully!",
              description: `Account created for ${newUserName} (${newUserEmail}) with role: ${newUserRole}. The user can now sign in with their email and password.`,
            });

            setNewUserEmail("");
            setNewUserName("");
            setNewUserPassword("");
            setNewUserRole("receptionist");
            setShowAddUser(false);
            fetchAllUsers();
            fetchDashboardStats();
          }
        } catch (signupError: any) {
          toast({
            title: "Error Creating User",
            description: signupError.message,
            variant: "destructive",
          });
        }
      } else {
        toast({
          title: "Error",
          description: error.message,
          variant: "destructive",
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const toggleUserStatus = async (userId: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ is_active: !currentStatus })
        .eq("user_id", userId);

      if (error) throw error;

      toast({
        title: "User Updated",
        description: `User has been ${!currentStatus ? 'activated' : 'deactivated'}`,
      });

      fetchAllUsers();
      fetchDashboardStats();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const getRoleBadgeVariant = (role: string) => {
    switch (role) {
      case 'admin': return 'destructive';
      case 'manager': return 'default';
      case 'receptionist': return 'secondary';
      case 'housekeeping': return 'outline';
      case 'support': return 'secondary';
      default: return 'outline';
    }
  };

  const [deletingUsers, setDeletingUsers] = useState<Set<string>>(new Set());

  const removeUser = async (userId: string) => {
    if (!confirm("Are you sure you want to permanently delete this user? This action cannot be undone.")) return;
    
    // Prevent multiple simultaneous deletions of the same user
    if (deletingUsers.has(userId)) return;
    
    setDeletingUsers(prev => new Set(prev).add(userId));
    
    try {
      // Get the user's email before deleting
      const { data: userProfile } = await supabase
        .from("profiles")
        .select("email, full_name")
        .eq("user_id", userId)
        .single();

      // Call the database function to safely delete the user
      const { data, error } = await supabase.rpc('delete_user_completely', {
        target_user_id: userId
      });

      if (error) throw error;

      toast({
        title: "User Deleted Successfully",
        description: `User ${userProfile?.full_name || userProfile?.email || 'Unknown'} has been permanently removed from the system, including their authentication account.`,
      });
      
      fetchAllUsers();
      fetchDashboardStats();
    } catch (error: any) {
      toast({
        title: "Error Deleting User",
        description: error.message || "Failed to delete user. Please try again.",
        variant: "destructive",
      });
    } finally {
      setDeletingUsers(prev => {
        const newSet = new Set(prev);
        newSet.delete(userId);
        return newSet;
      });
    }
  };

  // Function to update profile when user signs up (this would be called from auth page)
  const updateProfileOnSignup = async (email: string, authUserId: string) => {
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ 
          user_id: authUserId,
          is_active: true 
        })
        .eq("email", email);

      if (error) throw error;
    } catch (error) {
      console.error("Error updating profile:", error);
    }
  };



  const navigationItems = [
    { icon: BarChart3, label: "Dashboard", value: "overview" },
    { icon: Hotel, label: "Room Management", value: "rooms" },
    { icon: Calendar, label: "Booking Management", value: "bookings" },
    { icon: CheckSquare, label: "Check-In/Out", value: "checkinout" },
    { icon: MapPin, label: "Availability", value: "availability" },
    { icon: CreditCard, label: "Payments", value: "payments" },
    { icon: BarChart3, label: "Reports", value: "reports" },
    { icon: Users, label: "Users", value: "users" }
  ];

  const Sidebar = ({ className = "" }: { className?: string }) => (
    <div className={`bg-card border-r border-border ${className}`}>
      <div className="p-4 lg:p-6">
        <div className="flex items-center gap-2 mb-6 lg:mb-8">
          <Shield className="h-6 w-6 lg:h-8 lg:w-8 text-primary" />
          <div>
            <h1 className="text-base lg:text-lg font-semibold">Admin Panel</h1>
            <p className="text-xs lg:text-sm text-muted-foreground truncate">{profile.full_name}</p>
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
      
      <div className="absolute bottom-4 left-4 right-4 space-y-2">
        <ThemeToggle />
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
            <Shield className="h-6 w-6 text-primary" />
            <span className="font-semibold text-sm">Admin Panel</span>
          </div>
          <div className="w-9" /> {/* Spacer for centering */}
        </div>

        <div className="p-3 lg:p-6">
          <div className="mb-4 lg:mb-6">
            <h1 className="text-xl lg:text-3xl font-bold">Admin Dashboard</h1>
            <p className="text-sm lg:text-base text-muted-foreground">Manage your hotel operations and staff</p>
          </div>

          <Tabs defaultValue="overview" className="space-y-4 lg:space-y-6">
            <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 text-xs lg:text-sm overflow-x-auto h-auto p-1">
              <TabsTrigger value="overview" className="text-xs lg:text-sm whitespace-nowrap">Overview</TabsTrigger>
              <TabsTrigger value="rooms" className="text-xs lg:text-sm whitespace-nowrap">Rooms</TabsTrigger>
              <TabsTrigger value="bookings" className="text-xs lg:text-sm whitespace-nowrap">Bookings</TabsTrigger>
              <TabsTrigger value="checkinout" className="text-xs lg:text-sm whitespace-nowrap">Check-In/Out</TabsTrigger>
              <TabsTrigger value="availability" className="text-xs lg:text-sm whitespace-nowrap">Availability</TabsTrigger>
              <TabsTrigger value="payments" className="text-xs lg:text-sm whitespace-nowrap">Payments</TabsTrigger>
              <TabsTrigger value="reports" className="text-xs lg:text-sm whitespace-nowrap">Reports</TabsTrigger>
              <TabsTrigger value="users" className="text-xs lg:text-sm whitespace-nowrap">Users</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-4 lg:space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-6">
                <Card className="animate-fade-in">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-xs lg:text-sm font-medium">Total Room Units</CardTitle>
                    <Hotel className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-xl lg:text-2xl font-bold">{dashboardStats.totalRooms}</div>
                    <p className="text-xs text-muted-foreground">Available for booking</p>
                  </CardContent>
                </Card>

                <Card className="animate-fade-in [animation-delay:100ms]">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-xs lg:text-sm font-medium">Active Bookings</CardTitle>
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-xl lg:text-2xl font-bold">{dashboardStats.activeBookings}</div>
                    <p className="text-xs text-muted-foreground">Currently occupied</p>
                  </CardContent>
                </Card>

                <Card className="animate-fade-in [animation-delay:200ms]">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-xs lg:text-sm font-medium">Monthly Revenue</CardTitle>
                    <CreditCard className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-xl lg:text-2xl font-bold">${dashboardStats.monthlyRevenue.toLocaleString()}</div>
                    <p className="text-xs text-muted-foreground">This month</p>
                  </CardContent>
                </Card>

                <Card className="animate-fade-in [animation-delay:300ms]">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-xs lg:text-sm font-medium">Staff Members</CardTitle>
                    <Users className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-xl lg:text-2xl font-bold">{dashboardStats.staffMembers}</div>
                    <p className="text-xs text-muted-foreground">Active team</p>
                  </CardContent>
                </Card>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
                <Card className="animate-fade-in [animation-delay:400ms]">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-xs lg:text-sm font-medium">Today's Check-ins</CardTitle>
                    <CheckSquare className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-xl lg:text-2xl font-bold">{dashboardStats.todayCheckIns}</div>
                    <p className="text-xs text-muted-foreground">Guests arriving</p>
                  </CardContent>
                </Card>

                <Card className="animate-fade-in [animation-delay:500ms]">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-xs lg:text-sm font-medium">Today's Check-outs</CardTitle>
                    <CheckSquare className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-xl lg:text-2xl font-bold">{dashboardStats.todayCheckOuts}</div>
                    <p className="text-xs text-muted-foreground">Guests departing</p>
                  </CardContent>
                </Card>

                <Card className="animate-fade-in [animation-delay:600ms]">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-xs lg:text-sm font-medium">Occupancy Rate</CardTitle>
                    <BarChart3 className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-xl lg:text-2xl font-bold">{dashboardStats.occupancyRate}%</div>
                    <p className="text-xs text-muted-foreground">Current occupancy</p>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="rooms">
              <RoomManagement userRole={profile.role} />
            </TabsContent>

            <TabsContent value="bookings">
              <BookingManagement userRole={profile.role} />
            </TabsContent>

            <TabsContent value="checkinout">
              <CheckInOutManagement userRole={profile.role} />
            </TabsContent>

            <TabsContent value="availability">
              <AvailabilityManagement />
            </TabsContent>

            <TabsContent value="payments">
              <PaymentManagement />
            </TabsContent>

            <TabsContent value="reports">
              <ReportsManagement />
            </TabsContent>

            <TabsContent value="users" className="space-y-4 lg:space-y-6">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h2 className="text-xl lg:text-2xl font-bold">User Management</h2>
                  <p className="text-sm text-muted-foreground">Manage your hotel staff accounts</p>
                </div>
                <Dialog open={showAddUser} onOpenChange={setShowAddUser}>
                  <DialogTrigger asChild>
                    <Button className="w-full sm:w-auto">
                      <Plus className="mr-2 h-4 w-4" />
                      Add User
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="w-[95vw] max-w-md">
                    <DialogHeader>
                      <DialogTitle>Add New User</DialogTitle>
                      <DialogDescription>
                        Create a new user account for your staff
                      </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleAddUser} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="name">Full Name</Label>
                        <Input
                          id="name"
                          value={newUserName}
                          onChange={(e) => setNewUserName(e.target.value)}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="email">Email</Label>
                        <Input
                          id="email"
                          type="email"
                          value={newUserEmail}
                          onChange={(e) => setNewUserEmail(e.target.value)}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="password">Password</Label>
                        <Input
                          id="password"
                          type="password"
                          value={newUserPassword}
                          onChange={(e) => setNewUserPassword(e.target.value)}
                          required
                          placeholder="Enter password for the new user"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="role">Role</Label>
                        <Select value={newUserRole} onValueChange={setNewUserRole}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="admin">Admin</SelectItem>
                            <SelectItem value="manager">Manager</SelectItem>
                            <SelectItem value="receptionist">Receptionist</SelectItem>
                            <SelectItem value="housekeeping">Housekeeping</SelectItem>
                            <SelectItem value="support">Support</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <Button type="submit" className="w-full" disabled={loading}>
                        {loading ? "Creating..." : "Create User"}
                      </Button>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg lg:text-xl">Staff Members</CardTitle>
                  <CardDescription>Manage your hotel staff accounts and permissions</CardDescription>
                </CardHeader>
                <CardContent>
                  {/* Mobile View */}
                  <div className="lg:hidden space-y-4">
                    {allUsers.map((userProfile) => (
                      <Card key={userProfile.id} className="p-4">
                        <div className="space-y-3">
                          <div className="flex justify-between items-start">
                            <div>
                              <h3 className="font-medium">{userProfile.full_name}</h3>
                              <p className="text-sm text-muted-foreground">{userProfile.email}</p>
                            </div>
                            <Badge variant={getRoleBadgeVariant(userProfile.role)}>
                              {userProfile.role}
                            </Badge>
                          </div>
                          <div className="flex justify-between items-center">
                            <Badge variant={userProfile.is_active ? "default" : "secondary"}>
                              {userProfile.is_active ? "Active" : "Inactive"}
                            </Badge>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => toggleUserStatus(userProfile.user_id, userProfile.is_active)}
                            >
                              {userProfile.is_active ? "Deactivate" : "Activate"}
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => removeUser(userProfile.user_id)}
                              disabled={deletingUsers.has(userProfile.user_id)}
                            >
                              {deletingUsers.has(userProfile.user_id) ? (
                                "Deleting..."
                              ) : (
                                <Trash2 className="h-4 w-4" />
                              )}
                            </Button>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>

                  {/* Desktop Table View */}
                  <div className="hidden lg:block overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Name</TableHead>
                          <TableHead>Email</TableHead>
                          <TableHead>Role</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Created</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {allUsers.map((userProfile) => (
                          <TableRow key={userProfile.id}>
                            <TableCell className="font-medium">{userProfile.full_name}</TableCell>
                            <TableCell>{userProfile.email}</TableCell>
                            <TableCell>
                              <Badge variant={getRoleBadgeVariant(userProfile.role)}>
                                {userProfile.role}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge variant={userProfile.is_active ? "default" : "secondary"}>
                                {userProfile.is_active ? "Active" : "Inactive"}
                              </Badge>
                            </TableCell>
                            <TableCell>{new Date(userProfile.created_at).toLocaleDateString()}</TableCell>
                            <TableCell>
                              <div className="flex gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => toggleUserStatus(userProfile.user_id, userProfile.is_active)}
                                >
                                  {userProfile.is_active ? "Deactivate" : "Activate"}
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => removeUser(userProfile.user_id)}
                                  disabled={deletingUsers.has(userProfile.user_id)}
                                >
                                  {deletingUsers.has(userProfile.user_id) ? (
                                    "Deleting..."
                                  ) : (
                                    <Trash2 className="h-4 w-4" />
                                  )}
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            </Tabs>
          </div>
        </div>
      </div>
    );
  };

  export default AdminDashboard;
