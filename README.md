# UiPath PDF Document Reviewer

A professional enterprise Action App for reviewing PDF documents from UiPath Storage Buckets with approval workflows. This application integrates seamlessly with UiPath Action Center to facilitate human-in-the-loop (HITL) workflows by displaying PDF documents and enabling reviewers to provide feedback and make critical decisions.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/swati354/uipath-pdf-document-reviewer-2)

## Features

- **Secure PDF Retrieval**: Fetches PDF documents from specified UiPath Storage Buckets using bucketId, folderId, and path
- **Direct PDF Rendering**: Displays PDFs using direct HTTPS URLs, ensuring compatibility within Action Center iframe environment
- **User Input & Validation**: Collects mandatory remarks from reviewers with client-side validation
- **Decision Capture**: Allows reviewers to select clear outcomes (Approve/Reject) returned to UiPath automation workflow
- **Action Center Integration**: Fully integrates with UiPath Action Center for task lifecycle management
- **Professional UI**: Clean, enterprise-grade interface with high information density
- **Responsive Design**: Works seamlessly across desktop and mobile devices

## Technology Stack

- **Frontend**: React 18 + TypeScript + Vite
- **UI Framework**: ShadCN UI + Tailwind CSS
- **UiPath Integration**: uipath-sdk for Action Center communication
- **State Management**: Zustand for client state
- **Data Fetching**: @tanstack/react-query
- **Icons**: Lucide React
- **Date Handling**: date-fns
- **Deployment**: Cloudflare Pages

## Prerequisites

- [Bun](https://bun.sh/) runtime
- UiPath Orchestrator access with Storage Buckets
- UiPath Action Center for task management

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd uipath-pdf-document-reviewer
```

2. Install dependencies:
```bash
bun install
```

3. Configure environment variables:
```bash
cp .env.example .env
```

Edit `.env` with your UiPath credentials:
```env
VITE_UIPATH_BASE_URL=https://your-orchestrator.uipath.com
VITE_UIPATH_ORG_NAME=your-org-name
VITE_UIPATH_TENANT_NAME=your-tenant-name
VITE_UIPATH_ACCESS_TOKEN=your-access-token
```

## Development

Start the development server:
```bash
bun run dev
```

The application will be available at `http://localhost:3000`.

### Action Schema

The application expects the following inputs in `action-schema.json`:

```json
{
  "inputs": {
    "type": "object",
    "properties": {
      "bucketId": { "type": "number", "required": true },
      "folderId": { "type": "number", "required": true },
      "path": { "type": "string", "required": true }
    }
  },
  "outputs": {
    "type": "object",
    "properties": {
      "remarks": { "type": "string", "required": true }
    }
  },
  "outcomes": {
    "type": "object",
    "properties": {
      "Approve": { "type": "string" },
      "Reject": { "type": "string" }
    }
  }
}
```

## Usage

### In UiPath Action Center

1. Deploy the application to Cloudflare Pages
2. Configure the Action App in UiPath Action Center with the deployment URL
3. Create a UiPath process that sends tasks with required inputs:
   - `bucketId`: ID of the Storage Bucket
   - `folderId`: ID of the folder containing the PDF
   - `path`: Path to the PDF file within the bucket

### Workflow Integration

The application receives task data from Action Center and returns:
- **remarks**: User-provided comments about the document
- **outcome**: Either "Approve" or "Reject"

Example UiPath process integration:
```vb
' Send task to Action Center
Dim taskData As New Dictionary(Of String, Object) From {
    {"bucketId", 12345},
    {"folderId", 67890},
    {"path", "/documents/contract.pdf"}
}

' The Action App will return remarks and outcome
Dim result = ActionCenter.CreateTask("PDF Review", taskData)
```

## Project Structure

```
src/
├── components/
│   ├── action/          # Pre-built Action Center components
│   ├── ui/              # ShadCN UI components
│   └── layout/          # Layout components
├── hooks/
│   ├── useActionContext.ts    # Action Center integration
│   ├── useBucketFile.ts       # UiPath Storage Bucket access
│   └── ...
├── lib/
│   ├── uipath.ts        # UiPath SDK configuration
│   └── utils.ts         # Utility functions
├── pages/
│   └── ActionPage.tsx   # Main application page
└── types/
    └── action-schema.ts # Type definitions
```

## Building

Build the application for production:
```bash
bun run build
```

The built files will be in the `dist/` directory.

## Deployment

### Cloudflare Pages

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/swati354/uipath-pdf-document-reviewer-2)

1. **Automatic Deployment**: Click the deploy button above to automatically deploy to Cloudflare Pages

2. **Manual Deployment**:
   ```bash
   # Build the project
   bun run build
   
   # Deploy to Cloudflare Pages
   npx wrangler pages deploy dist
   ```

3. **Environment Variables**: Configure the following environment variables in Cloudflare Pages dashboard:
   - `VITE_UIPATH_BASE_URL`
   - `VITE_UIPATH_ORG_NAME`
   - `VITE_UIPATH_TENANT_NAME`
   - `VITE_UIPATH_ACCESS_TOKEN`

### UiPath Action Center Configuration

1. Navigate to Action Center in UiPath Orchestrator
2. Create a new Action App
3. Set the URL to your Cloudflare Pages deployment
4. Configure the action schema with the required inputs and outputs

## Development Guidelines

### Action Center Integration

- Use `useActionContext` hook for Action Center communication
- Form renders immediately with initial data - no loading state needed
- Wait for `hasActionCenterData` before making UiPath SDK calls

### UiPath SDK Usage

- Always use React Query hooks instead of calling SDK directly
- Handle pagination from UiPath SDK responses
- Include folder scoping for most operations
- Implement proper loading states and error handling

### Code Quality

- Follow React best practices and hooks rules
- Use TypeScript for type safety
- Implement proper error boundaries
- Follow the established component patterns

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/new-feature`
3. Make your changes and add tests
4. Commit your changes: `git commit -am 'Add new feature'`
5. Push to the branch: `git push origin feature/new-feature`
6. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support and questions:
- Check the UiPath Documentation
- Review the Action Center integration guide
- Open an issue in this repository