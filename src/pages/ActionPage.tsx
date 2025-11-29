import React, { useEffect, useState, useRef } from 'react';
import { useActionContext } from '@/hooks/useActionContext';
import { useBucketFile } from '@/hooks/useBucketFile';
import { OutcomeButtons } from '@/components/action/OutcomeButtons';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { FileText, AlertCircle, CheckCircle, XCircle, Loader2, Eye } from 'lucide-react';
/**
 * Initial data for the form (shown before Action Center sends data)
 */
const INITIAL_DATA = {
  bucketId: 123456,
  folderId: 789012,
  path: '/documents/sample-document.pdf',
};
/**
 * PDF Document Reviewer Action App
 * 
 * Displays PDF documents from UiPath Storage Buckets and allows reviewers
 * to provide remarks and make approval/rejection decisions.
 */
export function ActionPage() {
  const {
    taskData,
    formData,
    isReadOnly,
    hasActionCenterData,
    updateField,
    completeTask,
  } = useActionContext({
    initialData: INITIAL_DATA,
  });
  const { getReadUri, loading: bucketLoading, error: bucketError } = useBucketFile();
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const hasFetchedRef = useRef(false);
  // Fetch PDF URL when we have the required data and SDK is initialized
  useEffect(() => {
    if (!hasActionCenterData || hasFetchedRef.current) return;
    if (!formData.bucketId || !formData.folderId || !formData.path) return;
    hasFetchedRef.current = true;
    setPdfLoading(true);
    setPdfError(null);
    const fetchPdfUrl = async () => {
      try {
        console.log('[PDF Viewer] Fetching PDF URL for:', {
          bucketId: formData.bucketId,
          folderId: formData.folderId,
          path: formData.path,
        });
        const fileInfo = await getReadUri({
          bucketId: Number(formData.bucketId),
          folderId: Number(formData.folderId),
          path: String(formData.path),
          expiryInMinutes: 60, // 1 hour expiry
        });
        if (fileInfo?.uri) {
          setPdfUrl(fileInfo.uri);
          console.log('[PDF Viewer] PDF URL retrieved successfully');
        } else {
          throw new Error('No URI returned from bucket service');
        }
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to load PDF';
        console.error('[PDF Viewer] Error fetching PDF:', err);
        setPdfError(errorMessage);
      } finally {
        setPdfLoading(false);
      }
    };
    fetchPdfUrl();
  }, [hasActionCenterData, formData.bucketId, formData.folderId, formData.path, getReadUri]);
  // Check if required outputs are filled
  const isFormValid = formData.remarks && String(formData.remarks).trim().length > 0;
  // Handle remarks change
  const handleRemarksChange = (value: string) => {
    updateField('remarks', value);
  };
  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="py-8 md:py-10 lg:py-12">
          {/* Preview mode indicator */}
          {!hasActionCenterData && (
            <Alert className="mb-6 border-yellow-200 bg-yellow-50 dark:bg-yellow-950 dark:border-yellow-800">
              <Eye className="h-4 w-4 text-yellow-600" />
              <AlertTitle className="text-yellow-800 dark:text-yellow-200">Preview Mode</AlertTitle>
              <AlertDescription className="text-yellow-700 dark:text-yellow-300">
                Showing sample data. In Action Center, real task data will be displayed.
              </AlertDescription>
            </Alert>
          )}
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center gap-4 mb-4">
              <div className="h-12 w-12 rounded-lg bg-primary flex items-center justify-center">
                <FileText className="h-6 w-6 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-foreground">
                  PDF Document Review
                </h1>
                <p className="text-muted-foreground">
                  Review the document and provide your assessment
                </p>
              </div>
            </div>
            {/* Document info */}
            <div className="text-sm text-muted-foreground space-y-1">
              <p><span className="font-medium">Bucket ID:</span> {formData.bucketId}</p>
              <p><span className="font-medium">Folder ID:</span> {formData.folderId}</p>
              <p><span className="font-medium">Document Path:</span> {formData.path}</p>
            </div>
          </div>
          {/* Read-only notice */}
          {isReadOnly && (
            <Alert className="mb-6">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Read Only</AlertTitle>
              <AlertDescription>
                This task has already been completed and cannot be modified.
              </AlertDescription>
            </Alert>
          )}
          {/* Main content layout */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* PDF Viewer Panel - Left side (2/3 width) */}
            <div className="lg:col-span-2">
              <Card className="h-full">
                <CardHeader className="pb-4">
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    Document Viewer
                  </CardTitle>
                  <CardDescription>
                    Review the PDF document below
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="border border-border rounded-lg overflow-hidden bg-muted/30">
                    {/* Loading state */}
                    {(pdfLoading || bucketLoading) && (
                      <div className="h-96 flex flex-col items-center justify-center space-y-4">
                        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                        <div className="text-center space-y-2">
                          <p className="text-sm font-medium">Loading document...</p>
                          <p className="text-xs text-muted-foreground">
                            Fetching PDF from UiPath Storage Bucket
                          </p>
                        </div>
                        <div className="w-full max-w-xs space-y-2">
                          <Skeleton className="h-4 w-full" />
                          <Skeleton className="h-4 w-3/4" />
                          <Skeleton className="h-4 w-1/2" />
                        </div>
                      </div>
                    )}
                    {/* Error state */}
                    {(pdfError || bucketError) && !pdfLoading && !bucketLoading && (
                      <div className="h-96 flex flex-col items-center justify-center space-y-4 p-6">
                        <XCircle className="h-12 w-12 text-destructive" />
                        <div className="text-center space-y-2">
                          <p className="text-sm font-medium text-destructive">
                            Failed to load document
                          </p>
                          <p className="text-xs text-muted-foreground max-w-md">
                            {pdfError || bucketError}
                          </p>
                        </div>
                        <Alert className="max-w-md">
                          <AlertCircle className="h-4 w-4" />
                          <AlertDescription className="text-xs">
                            Please verify the bucket ID, folder ID, and file path are correct.
                            Ensure you have proper permissions to access this document.
                          </AlertDescription>
                        </Alert>
                      </div>
                    )}
                    {/* PDF iframe */}
                    {pdfUrl && !pdfLoading && !bucketLoading && !pdfError && !bucketError && (
                      <iframe
                        src={pdfUrl}
                        className="w-full h-96 lg:h-[600px]"
                        title="PDF Document"
                        style={{ border: 'none' }}
                        onLoad={() => console.log('[PDF Viewer] PDF loaded successfully')}
                        onError={() => {
                          console.error('[PDF Viewer] PDF failed to load in iframe');
                          setPdfError('Failed to display PDF in viewer');
                        }}
                      />
                    )}
                    {/* Preview mode placeholder */}
                    {!hasActionCenterData && !pdfUrl && !pdfLoading && !bucketLoading && (
                      <div className="h-96 flex flex-col items-center justify-center space-y-4 p-6 bg-gradient-to-br from-muted/50 to-muted/30">
                        <FileText className="h-16 w-16 text-muted-foreground/50" />
                        <div className="text-center space-y-2">
                          <p className="text-sm font-medium text-muted-foreground">
                            PDF Document Preview
                          </p>
                          <p className="text-xs text-muted-foreground">
                            In Action Center, the actual PDF will be displayed here
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
            {/* Review Panel - Right side (1/3 width) */}
            <div className="space-y-6">
              {/* Assessment Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Your Assessment</CardTitle>
                  <CardDescription>
                    Provide your review comments
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="remarks" className="text-sm font-medium">
                      Remarks <span className="text-destructive">*</span>
                    </Label>
                    <Textarea
                      id="remarks"
                      placeholder="Enter your assessment, observations, and reasoning for your decision..."
                      value={formData.remarks || ''}
                      onChange={(e) => handleRemarksChange(e.target.value)}
                      disabled={isReadOnly}
                      className="min-h-[120px] resize-none"
                      required
                    />
                    <p className="text-xs text-muted-foreground">
                      Please provide detailed comments about your review
                    </p>
                  </div>
                </CardContent>
              </Card>
              {/* Decision Card */}
              {!isReadOnly && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      Decision
                      {isFormValid && (
                        <CheckCircle className="h-4 w-4 text-green-600" />
                      )}
                    </CardTitle>
                    <CardDescription>
                      Select your decision to complete the review
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <OutcomeButtons
                      outcomes={['Approve', 'Reject']}
                      onOutcome={completeTask}
                      disabled={!isFormValid}
                    />
                    {!isFormValid && (
                      <Alert>
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription className="text-sm">
                          Please provide remarks before making a decision.
                        </AlertDescription>
                      </Alert>
                    )}
                    {isFormValid && (
                      <Alert className="border-green-200 bg-green-50 dark:bg-green-950 dark:border-green-800">
                        <CheckCircle className="h-4 w-4 text-green-600" />
                        <AlertDescription className="text-green-700 dark:text-green-300 text-sm">
                          Ready to submit your decision.
                        </AlertDescription>
                      </Alert>
                    )}
                  </CardContent>
                </Card>
              )}
              {/* Task Status for Read-only */}
              {isReadOnly && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Task Status</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-2 text-sm">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <span className="text-muted-foreground">Task completed</span>
                    </div>
                    {formData.remarks && (
                      <div className="mt-4 p-3 bg-muted rounded-lg">
                        <p className="text-xs font-medium text-muted-foreground mb-1">
                          Final Remarks:
                        </p>
                        <p className="text-sm">{formData.remarks}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
          {/* Footer */}
          <div className="mt-12 pt-8 border-t border-border">
            <div className="text-center text-sm text-muted-foreground">
              © Powered by UiPath
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
export default ActionPage;