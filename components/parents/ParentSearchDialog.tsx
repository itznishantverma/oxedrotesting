'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Search, User, Users, CheckCircle2 } from 'lucide-react';
import { ParentSearchResult } from '@/lib/types/parents';

interface ParentSearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (parent: ParentSearchResult) => void;
  excludeParentIds?: string[];
}

export function ParentSearchDialog({
  open,
  onOpenChange,
  onSelect,
  excludeParentIds = [],
}: ParentSearchDialogProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [results, setResults] = useState<ParentSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedTab, setSelectedTab] = useState('details');

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;

    setLoading(true);
    try {
      const response = await fetch(`/api/parents/search?q=${encodeURIComponent(searchQuery)}`);
      const data = await response.json();

      const filtered = data.data?.filter(
        (p: ParentSearchResult) => !excludeParentIds.includes(p.id)
      ) || [];

      setResults(filtered);
    } catch (error) {
      console.error('Error searching parents:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSiblingSearch = async (studentId: string) => {
    if (!studentId.trim()) return;

    setLoading(true);
    try {
      const response = await fetch(`/api/parents/by-sibling/${studentId}`);
      const data = await response.json();

      const filtered = data.data?.filter(
        (p: ParentSearchResult) => !excludeParentIds.includes(p.id)
      ) || [];

      setResults(filtered);
    } catch (error) {
      console.error('Error searching parents by sibling:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectParent = (parent: ParentSearchResult) => {
    onSelect(parent);
    onOpenChange(false);
    setSearchQuery('');
    setResults([]);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Search for Existing Parent</DialogTitle>
        </DialogHeader>

        <Tabs value={selectedTab} onValueChange={setSelectedTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="details">
              <User className="h-4 w-4 mr-2" />
              Search by Details
            </TabsTrigger>
            <TabsTrigger value="sibling">
              <Users className="h-4 w-4 mr-2" />
              Search by Sibling
            </TabsTrigger>
          </TabsList>

          <TabsContent value="details" className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="Search by name, email, phone, or unique ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              />
              <Button onClick={handleSearch} disabled={loading}>
                <Search className="h-4 w-4 mr-2" />
                Search
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="sibling" className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="Enter student ID or admission number..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSiblingSearch(e.currentTarget.value)}
              />
              <Button onClick={() => handleSiblingSearch(searchQuery)} disabled={loading}>
                <Search className="h-4 w-4 mr-2" />
                Search
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">
              Find parents of a sibling to link them to this student
            </p>
          </TabsContent>
        </Tabs>

        <div className="space-y-2 mt-4">
          {loading && (
            <div className="text-center py-8 text-muted-foreground">
              Searching...
            </div>
          )}

          {!loading && results.length === 0 && searchQuery && (
            <div className="text-center py-8 text-muted-foreground">
              No parents found matching your search
            </div>
          )}

          {!loading && results.length > 0 && (
            <div className="space-y-2">
              {results.map((parent) => (
                <div
                  key={parent.id}
                  className="flex items-center gap-4 p-4 border rounded-lg hover:bg-accent cursor-pointer transition-colors"
                  onClick={() => handleSelectParent(parent)}
                >
                  <Avatar className="h-12 w-12">
                    <AvatarImage src={parent.photo_url || undefined} />
                    <AvatarFallback>
                      {parent.first_name?.[0]}{parent.last_name?.[0]}
                    </AvatarFallback>
                  </Avatar>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium truncate">
                        {parent.first_name} {parent.middle_name && parent.middle_name + ' '}{parent.last_name}
                      </p>
                      {parent.user ? (
                        <Badge variant="default" className="shrink-0">
                          Has Account
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="shrink-0">
                          No Account
                        </Badge>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground mt-1">
                      {parent.user?.unique_id && (
                        <span>ID: {parent.user.unique_id}</span>
                      )}
                      {parent.personal_email && (
                        <span className="truncate">{parent.personal_email}</span>
                      )}
                      {parent.phone_primary && (
                        <span>{parent.phone_primary}</span>
                      )}
                    </div>

                    {parent.linked_students_count > 0 && (
                      <p className="text-xs text-muted-foreground mt-1">
                        Linked to {parent.linked_students_count} student{parent.linked_students_count !== 1 ? 's' : ''}
                      </p>
                    )}
                  </div>

                  <CheckCircle2 className="h-5 w-5 text-primary shrink-0" />
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
