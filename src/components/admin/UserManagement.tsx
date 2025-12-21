import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { Users, Crown, Shield, UserCog, Trash2 } from 'lucide-react';

interface User {
  id: string;
  email: string;
  created_at: string;
  profiles?: {
    full_name: string | null;
    phone: string | null;
  };
  user_roles?: Array<{
    role: string;
  }>;
}

export const UserManagement = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [roleDialogOpen, setRoleDialogOpen] = useState(false);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('user_id, full_name, phone');

      if (profileError) throw profileError;

      const { data: rolesData } = await supabase
        .from('user_roles')
        .select('user_id, role');

      const combined = profileData?.map(profile => ({
        id: profile.user_id,
        email: '',
        created_at: new Date().toISOString(),
        profiles: {
          full_name: profile.full_name,
          phone: profile.phone
        },
        user_roles: rolesData?.filter(r => r.user_id === profile.user_id).map(r => ({ role: r.role }))
      })) || [];

      setUsers(combined);
    } catch (error: any) {
      toast({
        title: 'Error loading users',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const assignRole = async (userId: string, role: 'admin' | 'moderator' | 'user') => {
    try {
      // First remove existing roles
      await supabase
        .from('user_roles')
        .delete()
        .eq('user_id', userId);

      // Then add new role - only admin and user are supported
      const roleToInsert = (role === 'moderator' ? 'user' : role).trim() as 'admin' | 'user';
      console.log('[UserManagement] Assigning role', { userId, roleToInsert });
      const { error } = await supabase
        .from('user_roles')
        .insert([{ user_id: userId, role: roleToInsert }]);

      if (error) throw error;

      try {
        await supabase.rpc('log_admin_action', {
          p_action_type: 'UPDATE',
          p_module_name: 'users',
          p_entity_type: 'user_role',
          p_entity_id: userId,
          p_changes: { role: roleToInsert },
          p_metadata: null
        });
      } catch (logErr) {
        console.warn('[UserManagement] log_admin_action failed (non-blocking):', logErr);
      }

      toast({
        title: 'Role assigned',
        description: `User role updated to ${role}`,
      });

      loadUsers();
      setRoleDialogOpen(false);
    } catch (error: any) {
      toast({
        title: 'Error assigning role',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const getRoleBadge = (roles: Array<{ role: string }> | undefined) => {
    if (!roles || roles.length === 0) {
      return <Badge variant="outline">User</Badge>;
    }

    const role = roles[0].role;
    const colors: Record<string, string> = {
      admin: 'bg-red-500',
      moderator: 'bg-blue-500',
      user: 'bg-gray-500',
    };

    return (
      <Badge className={colors[role]}>
        {role === 'admin' && <Crown className="w-3 h-3 mr-1" />}
        {role === 'moderator' && <Shield className="w-3 h-3 mr-1" />}
        {role}
      </Badge>
    );
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            User Management
          </CardTitle>
          <p className="text-sm text-muted-foreground">Manage users and assign roles</p>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">Loading users...</div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Email</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Joined</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">{user.email}</TableCell>
                      <TableCell>{user.profiles?.full_name || '-'}</TableCell>
                      <TableCell>{getRoleBadge(user.user_roles)}</TableCell>
                      <TableCell>{new Date(user.created_at).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedUser(user);
                              setRoleDialogOpen(true);
                            }}
                          >
                            <UserCog className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={roleDialogOpen} onOpenChange={setRoleDialogOpen}>
        <DialogContent aria-describedby="role-dialog-description">
          <DialogHeader>
            <DialogTitle>Manage User Role</DialogTitle>
          </DialogHeader>
          <p id="role-dialog-description" className="sr-only">Select a role to assign to the user.</p>
          <div className="space-y-4">
            <div>
              <p className="text-sm text-muted-foreground mb-2">
                User: {selectedUser?.email || selectedUser?.id}
              </p>
              <Select
                defaultValue={selectedUser?.user_roles?.[0]?.role || 'user'}
                onValueChange={(value: 'admin' | 'moderator' | 'user') => {
                  if (selectedUser) {
                    assignRole(selectedUser.id, value);
                  }
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="user">User</SelectItem>
                  <SelectItem value="moderator">Moderator</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
