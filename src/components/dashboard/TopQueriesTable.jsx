import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Search } from 'lucide-react';

export default function TopQueriesTable({ queries }) {
  return (
    <Card className="shadow-lg border-slate-200">
      <CardHeader className="border-b border-slate-100">
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          <Search className="w-5 h-5 text-blue-600" />
          Top Queries
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50">
              <TableHead className="font-semibold">Query</TableHead>
              <TableHead className="font-semibold text-right">Clicks</TableHead>
              <TableHead className="font-semibold text-right">CTR</TableHead>
              <TableHead className="font-semibold text-right">Position</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {queries.map((query, idx) => (
              <TableRow key={idx} className="hover:bg-slate-50 transition-colors">
                <TableCell className="font-medium text-slate-900">{query.query}</TableCell>
                <TableCell className="text-right">{query.clicks.toLocaleString()}</TableCell>
                <TableCell className="text-right">
                  <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                    {(query.ctr * 100).toFixed(1)}%
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                    {query.position.toFixed(1)}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}