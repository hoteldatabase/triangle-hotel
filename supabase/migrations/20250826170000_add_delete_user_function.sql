-- Create function to safely delete a user and all their related data
CREATE OR REPLACE FUNCTION public.delete_user_completely(target_user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  current_user_role TEXT;
BEGIN
  -- Check if the current user is an admin
  SELECT role INTO current_user_role 
  FROM public.profiles 
  WHERE user_id = auth.uid();
  
  IF current_user_role != 'admin' THEN
    RAISE EXCEPTION 'Only admins can delete users';
  END IF;
  
  -- Prevent admin from deleting themselves
  IF target_user_id = auth.uid() THEN
    RAISE EXCEPTION 'Cannot delete your own account';
  END IF;
  
  -- Clean up foreign key references before deletion
  -- Set created_by to NULL for any profiles created by this user
  UPDATE public.profiles 
  SET created_by = NULL 
  WHERE created_by = target_user_id;
  
  -- Delete any user invitations sent by this user
  DELETE FROM public.user_invitations 
  WHERE invited_by = target_user_id;
  
  -- Delete the user profile (this will cascade to auth.users due to foreign key)
  DELETE FROM public.profiles WHERE user_id = target_user_id;
  
  -- Delete from auth.users table
  DELETE FROM auth.users WHERE id = target_user_id;
  
  RETURN TRUE;
EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Failed to delete user: %', SQLERRM;
END;
$$;

-- Grant execute permission to authenticated users (the function itself checks for admin role)
GRANT EXECUTE ON FUNCTION public.delete_user_completely(UUID) TO authenticated;

-- Add policy to allow admins to delete profiles
CREATE POLICY "Admins can delete profiles" 
ON public.profiles 
FOR DELETE 
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() AND role = 'admin'
  )
);
