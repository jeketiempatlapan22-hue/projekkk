import { Card, CardContent } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-background">
      <Card className="w-full max-w-md mx-4">
        <CardContent className="pt-6">
          <div className="flex mb-4 gap-2 items-center">
            <h1 className="text-2xl font-bold text-foreground">404 - Halaman Tidak Ditemukan</h1>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            Halaman yang Anda cari tidak tersedia.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
