-- Create rooms table
CREATE TABLE public.rooms (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  room_number VARCHAR(10) NOT NULL UNIQUE,
  room_type VARCHAR(50) NOT NULL,
  description TEXT,
  price_per_night DECIMAL(10,2) NOT NULL,
  max_occupancy INTEGER NOT NULL DEFAULT 2,
  amenities TEXT[],
  images TEXT[],
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create bookings table
CREATE TABLE public.bookings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  room_id UUID NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  guest_name VARCHAR(255) NOT NULL,
  guest_email VARCHAR(255) NOT NULL,
  guest_phone VARCHAR(20),
  check_in_date DATE NOT NULL,
  check_out_date DATE NOT NULL,
  adults INTEGER NOT NULL DEFAULT 1,
  children INTEGER NOT NULL DEFAULT 0,
  total_amount DECIMAL(10,2) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'confirmed',
  special_requests TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create room_images table for better image management
CREATE TABLE public.room_images (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  room_id UUID NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  alt_text VARCHAR(255),
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.room_images ENABLE ROW LEVEL SECURITY;

-- RLS Policies for rooms
CREATE POLICY "Everyone can view active rooms" 
ON public.rooms 
FOR SELECT 
USING (is_active = true);

CREATE POLICY "Admins can manage all rooms" 
ON public.rooms 
FOR ALL 
USING (get_current_user_role() = 'admin');

CREATE POLICY "Staff can view all rooms" 
ON public.rooms 
FOR SELECT 
USING (get_current_user_role() IN ('admin', 'receptionist'));

-- RLS Policies for bookings
CREATE POLICY "Staff can view all bookings" 
ON public.bookings 
FOR SELECT 
USING (get_current_user_role() IN ('admin', 'receptionist'));

CREATE POLICY "Staff can manage bookings" 
ON public.bookings 
FOR ALL 
USING (get_current_user_role() IN ('admin', 'receptionist'));

-- RLS Policies for room_images
CREATE POLICY "Everyone can view room images" 
ON public.room_images 
FOR SELECT 
USING (true);

CREATE POLICY "Admins can manage room images" 
ON public.room_images 
FOR ALL 
USING (get_current_user_role() = 'admin');

-- Create triggers for updated_at
CREATE TRIGGER update_rooms_updated_at
BEFORE UPDATE ON public.rooms
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_bookings_updated_at
BEFORE UPDATE ON public.bookings
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Function to check room availability
CREATE OR REPLACE FUNCTION public.check_room_availability(
  room_id_param UUID,
  check_in_param DATE,
  check_out_param DATE
) RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT NOT EXISTS (
    SELECT 1 FROM public.bookings 
    WHERE room_id = room_id_param 
    AND status IN ('confirmed', 'checked_in')
    AND (
      (check_in_date <= check_in_param AND check_out_date > check_in_param) OR
      (check_in_date < check_out_param AND check_out_date >= check_out_param) OR
      (check_in_date >= check_in_param AND check_out_date <= check_out_param)
    )
  );
$$;

-- Function to get available rooms for date range
CREATE OR REPLACE FUNCTION public.get_available_rooms(
  check_in_param DATE,
  check_out_param DATE
) RETURNS TABLE (
  id UUID,
  room_number VARCHAR(10),
  room_type VARCHAR(50),
  description TEXT,
  price_per_night DECIMAL(10,2),
  max_occupancy INTEGER,
  amenities TEXT[],
  images TEXT[]
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT r.id, r.room_number, r.room_type, r.description, 
         r.price_per_night, r.max_occupancy, r.amenities, r.images
  FROM public.rooms r
  WHERE r.is_active = true
  AND public.check_room_availability(r.id, check_in_param, check_out_param);
$$;