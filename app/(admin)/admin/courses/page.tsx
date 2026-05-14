import Image from "next/image";
import Link from "next/link";
import { MOCK_COURSES } from "@/lib/mock-courses";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function AdminCoursesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-jakarta text-2xl font-bold text-navy-900 sm:text-3xl">
          Courses
        </h1>
        <p className="mt-2 text-slate-600">
          Global catalog moderation and visibility controls (demo list).
        </p>
      </div>
      <Card className="rounded-card border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="font-jakarta text-lg">Published & draft</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[72px]" />
                <TableHead>Title</TableHead>
                <TableHead>Instructor</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">View</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {MOCK_COURSES.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>
                    <div className="relative h-10 w-16 overflow-hidden rounded bg-slate-100">
                      <Image
                        src={c.thumbnail}
                        alt=""
                        fill
                        className="object-cover"
                        sizes="64px"
                      />
                    </div>
                  </TableCell>
                  <TableCell className="font-medium text-navy-900">{c.title}</TableCell>
                  <TableCell>{c.instructor.name}</TableCell>
                  <TableCell>
                    <Badge
                      variant="secondary"
                      className={
                        c.status === "published"
                          ? "rounded-badge bg-emerald-50 text-emerald-800"
                          : "rounded-badge bg-amber-50 text-amber-900"
                      }
                    >
                      {c.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button asChild size="sm" variant="outline" className="rounded-button">
                      <Link href={`/courses/${c.slug}`}>Open</Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
