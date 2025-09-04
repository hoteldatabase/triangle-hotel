-- Add room quantity tracking and improve room management
ALTER TABLE public.rooms ADD COLUMN quantity INTEGER NOT NULL DEFAULT 1;

-- Create room_units table to track individual room units
CREATE TABLE public.room_units (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  room_id UUID NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  unit_number VARCHAR NOT NULL, -- e.g., "101A", "101B" for multiple units of room type 101
  status VARCHAR NOT NULL DEFAULT 'available', -- available, occupied, maintenance, cleaning
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(room_id, unit_number)
);

-- Enable RLS
ALTER TABLE public.room_units ENABLE ROW LEVEL SECURITY;

-- RLS policies for room_units
CREATE POLICY "Everyone can view room units" 
ON public.room_units FOR SELECT 
USING (true);

CREATE POLICY "Staff can manage room units" 
ON public.room_units FOR ALL 
USING (get_current_user_role() = ANY (ARRAY['admin'::text, 'receptionist'::text]));

-- Add trigger for updated_at
CREATE TRIGGER update_room_units_updated_at
BEFORE UPDATE ON public.room_units
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Update bookings table to reference room_units instead of rooms directly
ALTER TABLE public.bookings ADD COLUMN room_unit_id UUID REFERENCES public.room_units(id);

-- Create payment records table
CREATE TABLE public.payments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  amount DECIMAL(10,2) NOT NULL,
  currency VARCHAR NOT NULL DEFAULT 'ETB',
  payment_method VARCHAR NOT NULL, -- chapa, cash, card, etc.
  payment_reference VARCHAR, -- Chapa transaction reference
  status VARCHAR NOT NULL DEFAULT 'pending', -- pending, completed, failed, refunded
  payment_date TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS for payments
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

-- RLS policies for payments
CREATE POLICY "Staff can manage payments" 
ON public.payments FOR ALL 
USING (get_current_user_role() = ANY (ARRAY['admin'::text, 'receptionist'::text]));

-- Add trigger for payments updated_at
CREATE TRIGGER update_payments_updated_at
BEFORE UPDATE ON public.payments
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Function to get available room units for a date range
CREATE OR REPLACE FUNCTION public.get_available_room_units(
  room_type_param VARCHAR,
  check_in_param DATE,
  check_out_param DATE
) RETURNS TABLE(
  room_id UUID,
  room_number VARCHAR,
  unit_id UUID,
  unit_number VARCHAR,
  price_per_night NUMERIC
) 
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT 
    r.id as room_id,
    r.room_number,
    ru.id as unit_id,
    ru.unit_number,
    r.price_per_night
  FROM public.rooms r
  JOIN public.room_units ru ON r.id = ru.room_id
  WHERE r.is_active = true
  AND ru.status = 'available'
  AND (room_type_param IS NULL OR r.room_type = room_type_param)
  AND NOT EXISTS (
    SELECT 1 FROM public.bookings b
    WHERE b.room_unit_id = ru.id
    AND b.status IN ('confirmed', 'checked_in')
    AND (
      (b.check_in_date <= check_in_param AND b.check_out_date > check_in_param) OR
      (b.check_in_date < check_out_param AND b.check_out_date >= check_out_param) OR
      (b.check_in_date >= check_in_param AND b.check_out_date <= check_out_param)
    )
  );
$$;