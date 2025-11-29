import React, { useState, useCallback } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  ChevronLeft, 
  ChevronRight, 
  ZoomIn, 
  ZoomOut, 
  RotateCcw,
  FileText,
  AlertCircle,
  Loader2
} from 'lucide-react';
import { cn } from '@/lib/utils';
// Set up PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.js`;
interface PDFViewerProps {
  /** URL or file path to the PDF */
  file: string | null;
  /** Additional CSS classes */
  className?: string;
  /** Loading state */
  loading?: boolean;
  /** Error message */
  error?: string | null;
  /** Callback when PDF loads successfully */
  onLoadSuccess?: (numPages: number) => void;
  /** Callback when PDF fails to load */
  onLoadError?: (error: Error) => void;
}
export function PDFViewer({
  file,
  className,
  loading = false,
  error = null,
  onLoadSuccess,
  onLoadError,
}: PDFViewerProps) {
  const [numPages, setNumPages] = useState<number>(0);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [scale, setScale] = useState<number>(1.0);
  const [rotation, setRotation] = useState<number>(0);
  const [documentLoading, setDocumentLoading] = useState<boolean>(false);
  const [documentError, setDocumentError] = useState<string | null>(null);
  const onDocumentLoadSuccess = useCallback(({ numPages }: { numPages: number }) => {
    console.log('[PDF Viewer] Document loaded successfully, pages:', numPages);
    setNumPages(numPages);
    setPageNumber(1);
    setDocumentLoading(false);
    setDocumentError(null);
    onLoadSuccess?.(numPages);
  }, [onLoadSuccess]);
  const onDocumentLoadError = useCallback((error: Error) => {
    console.error('[PDF Viewer] Document load error:', error);
    setDocumentLoading(false);
    setDocumentError(error.message);
    setNumPages(0);
    setPageNumber(1);
    onLoadError?.(error);
  }, [onLoadError]);
  const onDocumentLoadStart = useCallback(() => {
    console.log('[PDF Viewer] Document load started');
    setDocumentLoading(true);
    setDocumentError(null);
  }, []);
  const goToPrevPage = useCallback(() => {
    setPageNumber(prev => Math.max(prev - 1, 1));
  }, []);
  const goToNextPage = useCallback(() => {
    setPageNumber(prev => Math.min(prev + 1, numPages));
  }, [numPages]);
  const zoomIn = useCallback(() => {
    setScale(prev => Math.min(prev + 0.2, 3.0));
  }, []);
  const zoomOut = useCallback(() => {
    setScale(prev => Math.max(prev - 0.2, 0.5));
  }, []);
  const resetZoom = useCallback(() => {
    setScale(1.0);
  }, []);
  const rotate = useCallback(() => {
    setRotation(prev => (prev + 90) % 360);
  }, []);
  const isLoading = loading || documentLoading;
  const hasError = error || documentError;
  return (
    <Card className={cn('overflow-hidden', className)}>
      <CardContent className="p-0">
        {/* Controls Bar */}
        {file && !hasError && (
          <div className="flex items-center justify-between p-4 border-b border-border bg-muted/30">
            {/* Page Navigation */}
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={goToPrevPage}
                disabled={pageNumber <= 1 || isLoading}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="text-sm font-medium min-w-[80px] text-center">
                {isLoading ? '...' : `${pageNumber} / ${numPages}`}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={goToNextPage}
                disabled={pageNumber >= numPages || isLoading}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
            {/* Zoom and Rotation Controls */}
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={zoomOut}
                disabled={scale <= 0.5 || isLoading}
                title="Zoom Out"
              >
                <ZoomOut className="h-4 w-4" />
              </Button>
              <span className="text-sm font-medium min-w-[50px] text-center">
                {Math.round(scale * 100)}%
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={zoomIn}
                disabled={scale >= 3.0 || isLoading}
                title="Zoom In"
              >
                <ZoomIn className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={resetZoom}
                disabled={isLoading}
                title="Reset Zoom"
              >
                1:1
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={rotate}
                disabled={isLoading}
                title="Rotate"
              >
                <RotateCcw className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
        {/* PDF Content Area */}
        <div className="relative bg-muted/20">
          {/* Loading State */}
          {isLoading && (
            <div className="h-96 flex flex-col items-center justify-center space-y-4">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              <div className="text-center space-y-2">
                <p className="text-sm font-medium">Loading PDF document...</p>
                <p className="text-xs text-muted-foreground">
                  Please wait while the document is being processed
                </p>
              </div>
              <div className="w-full max-w-xs space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            </div>
          )}
          {/* Error State */}
          {hasError && !isLoading && (
            <div className="h-96 flex flex-col items-center justify-center space-y-4 p-6">
              <AlertCircle className="h-12 w-12 text-destructive" />
              <div className="text-center space-y-2">
                <p className="text-sm font-medium text-destructive">
                  Failed to load PDF document
                </p>
                <p className="text-xs text-muted-foreground max-w-md">
                  {hasError}
                </p>
              </div>
              <Alert className="max-w-md">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="text-xs">
                  Please verify the document exists and you have proper permissions to access it.
                  The document may be corrupted or in an unsupported format.
                </AlertDescription>
              </Alert>
            </div>
          )}
          {/* No File State */}
          {!file && !isLoading && !hasError && (
            <div className="h-96 flex flex-col items-center justify-center space-y-4 p-6 bg-gradient-to-br from-muted/50 to-muted/30">
              <FileText className="h-16 w-16 text-muted-foreground/50" />
              <div className="text-center space-y-2">
                <p className="text-sm font-medium text-muted-foreground">
                  No PDF document available
                </p>
                <p className="text-xs text-muted-foreground">
                  Please provide a valid PDF file to display
                </p>
              </div>
            </div>
          )}
          {/* PDF Document */}
          {file && !hasError && (
            <div className="flex justify-center p-4 overflow-auto max-h-[600px]">
              <Document
                file={file}
                onLoadStart={onDocumentLoadStart}
                onLoadSuccess={onDocumentLoadSuccess}
                onLoadError={onDocumentLoadError}
                loading=""
                error=""
                noData=""
              >
                <Page
                  pageNumber={pageNumber}
                  scale={scale}
                  rotate={rotation}
                  loading=""
                  error=""
                  noData=""
                  renderTextLayer={false}
                  renderAnnotationLayer={false}
                  className="shadow-lg"
                />
              </Document>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
export default PDFViewer;