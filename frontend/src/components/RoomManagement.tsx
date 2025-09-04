import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Plus, Edit2, Trash2, Bed, Users, Wifi, Coffee, Car, Tv, X } from "lucide-react";

interface Room {
  id: string;
  room_number: string;
  room_type: string;
  description: string;
  price_per_night: number;
  max_occupancy: number;
  quantity?: number;
  amenities: string[];
  images: string[];
  is_active: boolean;
  room_units?: Array<{
    id: string;
    unit_number: string;
    status: string;
  }>;
}

interface RoomManagementProps {
  userRole: string;
}

const RoomManagement = ({ userRole }: RoomManagementProps) => {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    room_number: "",
    room_type: "",
    description: "",
    price_per_night: "",
    max_occupancy: "",
    quantity: "1",
    amenities: [] as string[],
    images: [] as string[]
  });
  const [roomNumbers, setRoomNumbers] = useState<string[]>([]);
  const [roomStats, setRoomStats] = useState({
    totalRooms: 0,
    totalUnits: 0,
    availableUnits: 0,
    occupiedUnits: 0
  });
  const { toast } = useToast();

  const roomTypes = ["Standard", "Deluxe", "Suite", "Presidential"];
  const availableAmenities = ["WiFi", "TV", "Coffee Maker", "Parking", "Pool Access", "Gym Access", "Balcony", "Kitchen"];

  useEffect(() => {
    fetchRooms();
    fetchRoomStats();
  }, []);

  // Update room numbers when quantity changes
  useEffect(() => {
    const quantity = parseInt(formData.quantity) || 1;
    const currentRoomNumbers = [...roomNumbers];
    
    // Add new room numbers if quantity increased
    while (currentRoomNumbers.length < quantity) {
      currentRoomNumbers.push("");
    }
    
    // Remove extra room numbers if quantity decreased
    if (currentRoomNumbers.length > quantity) {
      currentRoomNumbers.splice(quantity);
    }
    
    setRoomNumbers(currentRoomNumbers);
  }, [formData.quantity]);

  const fetchRooms = async () => {
    try {
      const { data, error } = await supabase
        .from("rooms")
        .select(`
          *,
          room_units (
            id,
            unit_number,
            status
          )
        `)
        .order("room_number");

      if (error) throw error;
      setRooms(data || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to fetch rooms",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchRoomStats = async () => {
    try {
      const { data: rooms } = await supabase.from("rooms").select("*");
      const { data: units } = await supabase.from("room_units").select("*");
      
      setRoomStats({
        totalRooms: rooms?.length || 0,
        totalUnits: units?.length || 0,
        availableUnits: units?.filter(u => u.status === 'available').length || 0,
        occupiedUnits: units?.filter(u => u.status === 'occupied').length || 0
      });
    } catch (error) {
      console.error("Failed to fetch room stats:", error);
    }
  };

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleRoomNumberChange = (index: number, value: string) => {
    const newRoomNumbers = [...roomNumbers];
    newRoomNumbers[index] = value;
    setRoomNumbers(newRoomNumbers);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      // Validate room numbers
      if (parseInt(formData.quantity) > 1) {
        const emptyRoomNumbers = roomNumbers.filter(num => !num.trim());
        if (emptyRoomNumbers.length > 0) {
          toast({
            title: "Error",
            description: "Please fill in all room numbers",
            variant: "destructive",
          });
          return;
        }

        // Check for duplicate room numbers
        const uniqueRoomNumbers = new Set(roomNumbers.map(num => num.trim()));
        if (uniqueRoomNumbers.size !== roomNumbers.length) {
          toast({
            title: "Error",
            description: "Room numbers must be unique",
            variant: "destructive",
          });
          return;
        }
      }

      if (selectedRoom) {
        // Handle editing existing room
        const roomData = {
          room_number: formData.room_number,
          room_type: formData.room_type,
          description: formData.description,
          price_per_night: parseFloat(formData.price_per_night),
          max_occupancy: parseInt(formData.max_occupancy),
          quantity: parseInt(formData.quantity),
          amenities: formData.amenities,
          images: formData.images
        };

        const { error } = await supabase
          .from("rooms")
          .update(roomData)
          .eq("id", selectedRoom.id);
        if (error) throw error;
        toast({ title: "Success", description: "Room updated successfully" });
      } else {
        // Handle creating new rooms
        if (parseInt(formData.quantity) === 1) {
          // Single room creation
          const roomData = {
            room_number: formData.room_number,
            room_type: formData.room_type,
            description: formData.description,
            price_per_night: parseFloat(formData.price_per_night),
            max_occupancy: parseInt(formData.max_occupancy),
            quantity: 1,
            amenities: formData.amenities,
            images: formData.images
          };

          const { data: newRoom, error: roomError } = await supabase
            .from("rooms")
            .insert([roomData])
            .select()
            .single();
          
          if (roomError) throw roomError;

          // Create single room unit
          const { error: unitsError } = await supabase
            .from("room_units")
            .insert([{
              room_id: newRoom.id,
              unit_number: formData.room_number,
              status: 'available'
            }]);
          
          if (unitsError) throw unitsError;
          toast({ title: "Success", description: "Room created successfully" });
        } else {
          // Multiple rooms creation
          const roomsToCreate = roomNumbers.map(roomNumber => ({
            room_number: roomNumber,
            room_type: formData.room_type,
            description: formData.description,
            price_per_night: parseFloat(formData.price_per_night),
            max_occupancy: parseInt(formData.max_occupancy),
            quantity: 1,
            amenities: formData.amenities,
            images: formData.images
          }));

          const { data: newRooms, error: roomsError } = await supabase
            .from("rooms")
            .insert(roomsToCreate)
            .select();
          
          if (roomsError) throw roomsError;

          // Create room units for each room
          const unitsToCreate = newRooms.map(room => ({
            room_id: room.id,
            unit_number: room.room_number,
            status: 'available'
          }));

          const { error: unitsError } = await supabase
            .from("room_units")
            .insert(unitsToCreate);
          
          if (unitsError) throw unitsError;
          toast({ title: "Success", description: `${formData.quantity} rooms created successfully` });
        }
      }

      setIsDialogOpen(false);
      setSelectedRoom(null);
      setFormData({
        room_number: "",
        room_type: "",
        description: "",
        price_per_night: "",
        max_occupancy: "",
        quantity: "1",
        amenities: [],
        images: []
      });
      setRoomNumbers([]);
      fetchRooms();
      fetchRoomStats();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleEdit = (room: Room) => {
    setSelectedRoom(room);
    setFormData({
      room_number: room.room_number,
      room_type: room.room_type,
      description: room.description || "",
      price_per_night: room.price_per_night.toString(),
      max_occupancy: room.max_occupancy.toString(),
      quantity: room.quantity?.toString() || "1",
      amenities: room.amenities || [],
      images: room.images || []
    });
    setRoomNumbers([room.room_number]);
    setIsDialogOpen(true);
  };

  const handleDelete = async (roomId: string) => {
    if (!confirm("Are you sure you want to delete this room?")) return;
    
    try {
      const { error } = await supabase
        .from("rooms")
        .delete()
        .eq("id", roomId);
      
      if (error) throw error;
      toast({ title: "Success", description: "Room deleted successfully" });
      fetchRooms();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const toggleAmenity = (amenity: string) => {
    setFormData(prev => ({
      ...prev,
      amenities: prev.amenities.includes(amenity)
        ? prev.amenities.filter(a => a !== amenity)
        : [...prev.amenities, amenity]
    }));
  };

  const getAmenityIcon = (amenity: string) => {
    switch (amenity.toLowerCase()) {
      case 'wifi': return <Wifi className="h-4 w-4" />;
      case 'tv': return <Tv className="h-4 w-4" />;
      case 'coffee maker': return <Coffee className="h-4 w-4" />;
      case 'parking': return <Car className="h-4 w-4" />;
      default: return <Bed className="h-4 w-4" />;
    }
  };

  // Group rooms by type for display
  const getGroupedRooms = () => {
    const grouped = rooms.reduce((acc, room) => {
      const key = room.room_type;
      if (!acc[key]) {
        acc[key] = {
          room_type: room.room_type,
          price_per_night: room.price_per_night,
          max_occupancy: room.max_occupancy,
          amenities: room.amenities,
          is_active: room.is_active,
          rooms: [],
          total_units: 0,
          available_units: 0,
          occupied_units: 0,
          room_numbers: []
        };
      }
      
      acc[key].rooms.push(room);
      acc[key].total_units += room.room_units?.length || 0;
      acc[key].available_units += room.room_units?.filter((u: any) => u.status === 'available').length || 0;
      acc[key].occupied_units += room.room_units?.filter((u: any) => u.status === 'occupied').length || 0;
      acc[key].room_numbers.push(room.room_number);
      
      return acc;
    }, {} as Record<string, any>);

    return Object.values(grouped);
  };

  const handleDeleteRoomType = async (roomType: string) => {
    if (!confirm(`Are you sure you want to delete all ${roomType} rooms? This action cannot be undone.`)) return;
    
    try {
      const { error } = await supabase
        .from("rooms")
        .delete()
        .eq("room_type", roomType);
      
      if (error) throw error;
      toast({ title: "Success", description: `All ${roomType} rooms deleted successfully` });
      fetchRooms();
      fetchRoomStats();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleEditRoomType = (group: any) => {
    // For editing, we'll edit the first room of the type and apply changes to all
    const firstRoom = group.rooms[0];
    setSelectedRoom(firstRoom);
    setFormData({
      room_number: firstRoom.room_number,
      room_type: firstRoom.room_type,
      description: firstRoom.description || "",
      price_per_night: firstRoom.price_per_night.toString(),
      max_occupancy: firstRoom.max_occupancy.toString(),
      quantity: group.rooms.length.toString(),
      amenities: firstRoom.amenities || [],
      images: firstRoom.images || []
    });
    setRoomNumbers(group.room_numbers);
    setIsDialogOpen(true);
  };

  if (loading) {
    return <div className="flex justify-center items-center h-64">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Room Management</h2>
          <p className="text-sm lg:text-base text-muted-foreground">
            {userRole === 'admin' ? 'Manage hotel rooms, availability, and room configurations' : 'View room status, availability, and guest information'}
          </p>
        </div>
        {userRole === 'admin' && (
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="flex items-center gap-2">
                <Plus className="h-4 w-4" />
                Add Room
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{selectedRoom ? 'Edit Room' : 'Add New Room'}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="room_number">Room Number</Label>
                    <Input
                      id="room_number"
                      value={formData.room_number}
                      onChange={(e) => handleInputChange('room_number', e.target.value)}
                      required={parseInt(formData.quantity) === 1}
                      disabled={parseInt(formData.quantity) > 1}
                      placeholder={parseInt(formData.quantity) > 1 ? "Use individual room numbers below" : "e.g., 101"}
                    />
                  </div>
                  <div>
                    <Label htmlFor="room_type">Room Type</Label>
                    <Select value={formData.room_type} onValueChange={(value) => handleInputChange('room_type', value)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select room type" />
                      </SelectTrigger>
                      <SelectContent>
                        {roomTypes.map(type => (
                          <SelectItem key={type} value={type}>{type}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="price">Price per Night ($)</Label>
                    <Input
                      id="price"
                      type="number"
                      step="0.01"
                      value={formData.price_per_night}
                      onChange={(e) => handleInputChange('price_per_night', e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="occupancy">Max Occupancy</Label>
                    <Input
                      id="occupancy"
                      type="number"
                      value={formData.max_occupancy}
                      onChange={(e) => handleInputChange('max_occupancy', e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="quantity">Number of Rooms</Label>
                    <Input
                      id="quantity"
                      type="number"
                      min="1"
                      value={formData.quantity}
                      onChange={(e) => handleInputChange('quantity', e.target.value)}
                      required
                      disabled={!!selectedRoom} // Don't allow changing quantity when editing
                    />
                  </div>
                </div>

                {/* Individual Room Numbers Section */}
                {parseInt(formData.quantity) > 1 && !selectedRoom && (
                  <div>
                    <Label>Individual Room Numbers</Label>
                    <div className="grid grid-cols-2 gap-2 mt-2">
                      {roomNumbers.map((roomNumber, index) => (
                        <div key={index} className="flex items-center gap-2">
                          <Input
                            placeholder={`Room ${index + 1} number`}
                            value={roomNumber}
                            onChange={(e) => handleRoomNumberChange(index, e.target.value)}
                            required
                          />
                        </div>
                      ))}
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      Please specify unique room numbers for each room (e.g., 101, 102, 103)
                    </p>
                  </div>
                )}

                <div>
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => handleInputChange('description', e.target.value)}
                    rows={3}
                  />
                </div>

                <div>
                  <Label>Amenities</Label>
                  <div className="grid grid-cols-2 gap-2 mt-2">
                    {availableAmenities.map(amenity => (
                      <Button
                        key={amenity}
                        type="button"
                        variant={formData.amenities.includes(amenity) ? "default" : "outline"}
                        onClick={() => toggleAmenity(amenity)}
                        className="justify-start"
                      >
                        {getAmenityIcon(amenity)}
                        {amenity}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">
                    {selectedRoom ? 'Update Room' : 'Create Room'}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="grid gap-6">
        {/* Room Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Room Types</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{getGroupedRooms().length}</div>
              <p className="text-xs text-muted-foreground">Different room types</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Total Units</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{roomStats.totalUnits}</div>
              <p className="text-xs text-muted-foreground">Individual room units</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Available</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{roomStats.availableUnits}</div>
              <p className="text-xs text-muted-foreground">Ready for booking</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Occupied</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{roomStats.occupiedUnits}</div>
              <p className="text-xs text-muted-foreground">Currently booked</p>
            </CardContent>
          </Card>
        </div>

        {/* Rooms Table */}
        <Card>
                      <CardHeader>
              <CardTitle>Rooms by Type</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="min-w-[120px]">Room Type</TableHead>
                      <TableHead className="min-w-[140px]">Room Numbers</TableHead>
                      <TableHead className="min-w-[100px]">Price/Night</TableHead>
                      <TableHead className="min-w-[100px]">Occupancy</TableHead>
                      <TableHead className="min-w-[100px]">Total Units</TableHead>
                      <TableHead className="min-w-[140px]">Availability</TableHead>
                      <TableHead className="min-w-[120px]">Amenities</TableHead>
                      <TableHead className="min-w-[80px]">Status</TableHead>
                      {userRole === 'admin' && <TableHead className="min-w-[100px]">Actions</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {getGroupedRooms().map((group, index) => (
                      <TableRow key={index}>
                        <TableCell className="font-medium">{group.room_type}</TableCell>
                        <TableCell>
                          <div className="text-sm">
                            <div className="font-medium">{group.rooms.length} rooms</div>
                            <div className="text-muted-foreground">
                              {group.room_numbers.slice(0, 3).join(', ')}
                              {group.room_numbers.length > 3 && ` +${group.room_numbers.length - 3} more`}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>${group.price_per_night}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Users className="h-4 w-4" />
                            {group.max_occupancy}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            <div className="font-medium">{group.total_units} total</div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm space-y-1">
                            <div className="flex items-center gap-2">
                              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                              <span className="text-green-600 font-medium">{group.available_units} available</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                              <span className="text-red-600 font-medium">{group.occupied_units} occupied</span>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {group.amenities?.slice(0, 3).map((amenity: string) => (
                              <Badge key={amenity} variant="secondary" className="text-xs">
                                {amenity}
                              </Badge>
                            ))}
                            {group.amenities?.length > 3 && (
                              <Badge variant="outline" className="text-xs">
                                +{group.amenities.length - 3}
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={group.is_active ? "default" : "secondary"}>
                            {group.is_active ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                        {userRole === 'admin' && (
                          <TableCell>
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleEditRoomType(group)}
                                title="Edit room type"
                              >
                                <Edit2 className="h-4 w-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleDeleteRoomType(group.room_type)}
                                title="Delete all rooms of this type"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default RoomManagement;