# Usage

## CRITICAL: ACTION SCHEMA RULES

**When the user provides an image along with their request:**
- **ONLY use the fields the user explicitly mentions in their text prompt**

**Example:**
- User says: "Input should be nsn and quantity. Output should be comment."
- User provides an image showing 10 different fields
- **CORRECT**: Create action schema with ONLY `nsn`, `quantity` as inputs and `comment` as output. 
- **WRONG**: Extract all 10 fields from the image and add them to the action chema

**The user's text description is the ONLY source of truth for action schema fields.**

---

## CRITICAL: DO NOT MODIFY THESE FILES

The following files are pre-configured and MUST NOT be modified, regenerated, or rewritten:

| File | Reason |
|------|--------|
| `src/hooks/useActionContext.ts` | Action Center integration hook. Already configured. |
| `src/lib/uipath.ts` | UiPath SDK client configuration. Already configured. |
| `src/components/action/*` | Pre-built Action components. Use as-is. |
| `src/types/action-schema.ts` | Type definitions. Use as-is. |

**ONLY modify:** `src/pages/ActionPage.tsx` and `action-schema.json`

## Overview

UiPath Action App Template - Frontend React application for building Human-in-the-Loop (HITL) interfaces that integrate with UiPath Action Center.

- Frontend: React + TypeScript + ShadCN UI + Tailwind
- Integration: UiPath SDK TaskEventsService for Action Center communication
- Architecture: Pure frontend - runs inside Action Center iframe

## Key Pattern: No Loading State

**IMPORTANT:** Action Apps render immediately with initial data. There is NO loading state.
- Form displays right away with `initialData` values
- When Action Center sends real data, the form updates automatically
- This works in all environments: local dev, nucleus preview, and Action Center

## What is an Action App?

An Action App is a web application that:
1. **Receives data** from an automated process (inputs, inOuts)
2. **Displays a UI** for human review/interaction
3. **Collects user input** (outputs, modified inOuts)
4. **Captures a decision** (outcomes like Approve/Reject)
5. **Returns data** to the automation workflow

## Action Schema (action-schema.json)

Every Action App MUST have an `action-schema.json` file in the project root that defines the data contract:

```json
{
  "inputs": {
    "type": "object",
    "properties": {
      "applicantName": { "type": "string", "required": true },
      "loanAmount": { "type": "number", "required": true }
    }
  },
  "outputs": {
    "type": "object",
    "properties": {
      "riskFactor": { "type": "integer", "required": true },
      "reviewerComments": { "type": "string" }
    }
  },
  "inOuts": {
    "type": "object",
    "properties": {}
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

### Schema Rules

| Category | Description | Editable |
|----------|-------------|----------|
| `inputs` | Read-only data from automation | No (disabled) |
| `outputs` | Data user must provide | Yes |
| `inOuts` | Pre-filled, user can edit | Yes |
| `outcomes` | Decision buttons (Approve, Reject, etc.) | N/A |

### Property Types

| Type | Description |
|------|-------------|
| `string` | Text input |
| `number` | Decimal number |
| `integer` | Whole number |
| `boolean` | Checkbox/switch |
| `date` | Date picker |

### Schema Naming Rules
1. Use **camelCase** for property names: `applicantName`, `loanAmount`
2. **ALWAYS** have at least one outcome for task completion
3. Never use reserved keywords: `result`, `Result`

## useActionContext Hook

Main hook for Action Center integration. **No loading state needed.**

```typescript
import { useActionContext } from '@/hooks/useActionContext';

export function ActionPage() {
  const {
    taskData,              // Task metadata from Action Center (null until received)
    formData,              // Form state (inputs + outputs + inOuts)
    isReadOnly,            // Whether task is read-only (completed)
    hasActionCenterData,   // Whether Action Center has sent data yet
    updateField,           // Update a single field
    completeTask,          // Complete with outcome
  } = useActionContext({
    // Initial data shown immediately (before Action Center sends data)
    initialData: {
      applicantName: 'Test User',
      loanAmount: 25000,
    }
  });

  // NO loading check needed - form renders immediately

  return (
    <div>
      {/* Preview banner (shown before Action Center sends data) */}
      {!hasActionCenterData && (
        <div className="bg-yellow-100 p-2">Preview Mode</div>
      )}

      {/* Display inputs (read-only) */}
      <p>Applicant: {formData.applicantName}</p>
      <p>Loan Amount: ${formData.loanAmount}</p>

      {/* Collect outputs */}
      <input
        type="number"
        value={formData.riskFactor || ''}
        onChange={(e) => updateField('riskFactor', parseInt(e.target.value))}
        disabled={isReadOnly}
      />

      {/* Outcome buttons */}
      <button onClick={() => completeTask('Approve')}>Approve</button>
      <button onClick={() => completeTask('Reject')}>Reject</button>
    </div>
  );
}
```

## Using UiPath SDK Hooks (Entity Data, Buckets, etc.)

**CRITICAL:** When using SDK hooks like `useEntityRecords`, `useUiPathEntities`, or `useBucketFile`, you MUST wait for Action Center to initialize the SDK before making any API calls.

The SDK is initialized with proper credentials only AFTER Action Center sends data. If you call SDK methods before this, they will fail with 404 errors.

### Correct Pattern

```typescript
import { useActionContext } from '@/hooks/useActionContext';
import { useEntityRecords } from '@/hooks/useEntityRecords';

export function ActionPage() {
  const {
    formData,
    hasActionCenterData,  // TRUE only after SDK is initialized
    // ...
  } = useActionContext({ initialData: { entityName: 'SampleEntity' } });

  const { records, fetchByName, loading, error } = useEntityRecords();

  // CORRECT: Pass enabled: hasActionCenterData to skip fetch until SDK is ready
  useEffect(() => {
    if (formData.entityName) {
      fetchByName(formData.entityName as string, {
        enabled: hasActionCenterData  // Only fetch when SDK is initialized
      });
    }
  }, [hasActionCenterData, formData.entityName, fetchByName]);

  // ...
}
```

### Wrong Pattern (causes duplicate calls and errors)

```typescript
// WRONG: Fetching without checking hasActionCenterData
useEffect(() => {
  if (formData.entityName) {
    fetchByName(formData.entityName as string);  // First call fails, second succeeds
  }
}, [formData.entityName, fetchByName]);
```

### Why This Matters

1. Component mounts with `initialData` (e.g., `entityName: 'SampleEntity'`)
2. If you fetch immediately, SDK uses empty/default credentials → **404 error**
3. Action Center sends credentials → `initializeSdk()` runs → SDK is ready
4. `hasActionCenterData` becomes `true`
5. Now SDK calls will succeed

**Rule:** Always include `hasActionCenterData` in your useEffect dependency and condition when making SDK API calls.

### Entity Record Structure

Entity records from `useEntityRecords` have a **flat structure** - all fields are at the root level:

```typescript
// Record structure from the API:
{
  id: "record-123",           // Always present
  name: "John Doe",           // Custom field
  email: "john@example.com",  // Custom field
  status: "Active",           // Custom field
  // ... all other fields at root level
}
```

**IMPORTANT:** Do NOT look for data in `record.properties` or `record.data` - those don't exist. Access fields directly: `record.name`, `record.email`, etc.

```typescript
// CORRECT: Access fields directly
records.map(record => (
  <tr key={record.id}>
    <td>{record.name}</td>
    <td>{record.email}</td>
  </tr>
))

// WRONG: Looking for nested properties
record.properties?.name  // undefined - does NOT exist!
record.data?.name        // undefined - does NOT exist!
```

To display all fields dynamically:
```typescript
// Get all field names except 'id'
const fieldNames = Object.keys(records[0] || {}).filter(key => key !== 'id');

// Render table headers
{fieldNames.map(field => <th key={field}>{field}</th>)}

// Render table rows
{records.map(record => (
  <tr key={record.id}>
    {fieldNames.map(field => (
      <td key={field}>{String(record[field] ?? '')}</td>
    ))}
  </tr>
))}
```

## Pre-built Components

### OutcomeButtons

Renders outcome buttons with auto-icons:

```typescript
import { OutcomeButtons } from '@/components/action/OutcomeButtons';

<OutcomeButtons
  outcomes={['Approve', 'Reject', 'Escalate']}
  onOutcome={(outcome) => completeTask(outcome)}
  disabled={!isFormValid}
/>
```

### ActionFormField

Renders form fields based on type:

```typescript
import { ActionFormField } from '@/components/action/ActionFormField';

<ActionFormField
  name="reviewerComments"
  label="Comments"
  type="string"
  required={true}
  readOnly={false}
  value={formData.reviewerComments}
  onChange={(value) => updateField('reviewerComments', value)}
/>
```

### ReadOnlyField

Displays input values (read-only):

```typescript
import { ReadOnlyField } from '@/components/action/ActionFormField';

<ReadOnlyField
  label="Applicant Name"
  value={formData.applicantName}
/>
```

## Complete Example

```typescript
import { useActionContext } from '@/hooks/useActionContext';
import { OutcomeButtons } from '@/components/action/OutcomeButtons';
import { ReadOnlyField } from '@/components/action/ActionFormField';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';

export function ActionPage() {
  const {
    formData,
    isLoading,
    isReadOnly,
    isDevMode,
    updateField,
    completeTask,
  } = useActionContext({
    // Mock data for local testing
    devMockData: {
      applicantName: 'Jane Smith',
      loanAmount: 75000,
    }
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p>Loading task data...</p>
      </div>
    );
  }

  // Validate required outputs
  const isValid = formData.riskFactor !== undefined &&
                 formData.riskFactor >= 1 &&
                 formData.riskFactor <= 10;

  return (
    <div className="max-w-2xl mx-auto p-6 space-y-6">
      {/* Dev mode indicator */}
      {isDevMode && (
        <Alert>
          <AlertDescription>
            Running in development mode with mock data
          </AlertDescription>
        </Alert>
      )}

      {/* Application Details - Inputs (read-only) */}
      <Card>
        <CardHeader>
          <CardTitle>Application Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <ReadOnlyField label="Applicant Name" value={formData.applicantName} />
          <ReadOnlyField label="Loan Amount" value={`$${formData.loanAmount}`} />
        </CardContent>
      </Card>

      {/* Assessment - Outputs (user fills) */}
      <Card>
        <CardHeader>
          <CardTitle>Your Assessment</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Risk Factor (1-10) *</Label>
            <Input
              type="number"
              min={1}
              max={10}
              value={formData.riskFactor || ''}
              onChange={(e) => updateField('riskFactor', parseInt(e.target.value))}
              disabled={isReadOnly}
            />
          </div>
          <div>
            <Label>Comments</Label>
            <Textarea
              value={formData.reviewerComments || ''}
              onChange={(e) => updateField('reviewerComments', e.target.value)}
              disabled={isReadOnly}
            />
          </div>
        </CardContent>
      </Card>

      {/* Decision - Outcomes */}
      {!isReadOnly && (
        <Card>
          <CardHeader>
            <CardTitle>Decision</CardTitle>
          </CardHeader>
          <CardContent>
            <OutcomeButtons
              outcomes={['Approve', 'Reject']}
              onOutcome={completeTask}
              disabled={!isValid}
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
```

## File Structure

```
project-root/
├── action-schema.json          # REQUIRED: Action schema definition
├── src/
│   ├── lib/
│   │   └── uipath.ts           # SDK client (do not modify)
│   ├── hooks/
│   │   └── useActionContext.ts # Action Center hook (do not modify)
│   ├── components/
│   │   └── action/
│   │       ├── OutcomeButtons.tsx
│   │       ├── ActionFormField.tsx
│   │       └── ActionFormRenderer.tsx
│   ├── types/
│   │   └── action-schema.ts    # Type definitions
│   └── pages/
│       └── ActionPage.tsx      # Main action page (customize this)
```

## Development Workflow

### DO:
- Create `action-schema.json` with inputs, outputs, inOuts, outcomes
- Use `useActionContext` with `devMockData` for local testing
- Display inputs as read-only (disabled)
- Collect outputs with form fields
- Always have at least one outcome button
- Validate required outputs before enabling outcomes

### DO NOT:
- Add any fields to `action-schema.json` that the user did not explicitly specify
- Modify `src/types/action-schema.ts` - contains critical exports (getInputType, VBDataType)
- Modify `src/lib/uipath.ts` - SDK is pre-configured
- Modify `src/hooks/useActionContext.ts` - hook is ready to use
- Modify `src/components/action/*` - pre-built components
- Forget to pass `devMockData` for local testing
- Complete task without collecting required outputs

## Tech Stack

- React 18, TypeScript, Vite
- ShadCN UI, Tailwind CSS, Lucide icons
- uipath-sdk for Action Center integration

---

## Code Quality: Self-Review Before Output

**CRITICAL:** Before outputting any React component code, mentally trace through these checks:

### 1. Lifecycle Trace
Walk through: Mount → State Change → Unmount
- What runs on mount?
- What triggers re-renders?
- What could create a loop?

### 2. Hook Dependency Audit
For every `useEffect` and `useCallback`:
- Does this hook modify any value that's also in its dependency array?
- If yes → **INFINITE LOOP** - refactor immediately

### 3. Fetch-Once Verification
For any data fetching:
- Will this fetch run exactly once (or only when inputs change)?
- Is there a guard preventing duplicate fetches?

### 4. Cleanup Check
For URLs, subscriptions, timers, listeners:
- Is there a cleanup function in useEffect?
- Will cleanup run before the next effect and on unmount?

---

## Anti-Patterns: What Breaks and Why

### Anti-Pattern 1: State in Its Own Callback Dependencies

```typescript
// BROKEN - infinite loop
const [url, setUrl] = useState<string | null>(null);

const loadFile = useCallback(async () => {
  if (url) URL.revokeObjectURL(url);  // reads url
  const blob = await fetchFile();
  setUrl(URL.createObjectURL(blob));   // sets url → callback changes → effect runs → loop
}, [url]);  // url in deps causes loop

useEffect(() => { loadFile(); }, [loadFile]);
```

**Why it breaks:** `setUrl` changes `url` → `loadFile` gets new identity → `useEffect` runs → `loadFile()` called → `setUrl` → repeat forever.

**Fix:** Use a ref for values only needed for cleanup, not for rendering:

```typescript
// CORRECT
const urlRef = useRef<string | null>(null);
const [url, setUrl] = useState<string | null>(null);

const loadFile = useCallback(async () => {
  if (urlRef.current) URL.revokeObjectURL(urlRef.current);
  const blob = await fetchFile();
  const newUrl = URL.createObjectURL(blob);
  urlRef.current = newUrl;
  setUrl(newUrl);
}, [fetchFile]);  // no url dependency
```

### Anti-Pattern 2: Fetching Without Guards

```typescript
// BROKEN - fetches on every render cycle
useEffect(() => {
  fetchData().then(setData);
}, [fetchData]);  // fetchData from a hook changes identity
```

**Why it breaks:** If `fetchData` comes from a custom hook and isn't memoized, it gets a new reference each render.

**Fix:** Add a fetched flag or use the data itself as guard:

```typescript
// CORRECT
const hasFetchedRef = useRef(false);

useEffect(() => {
  if (hasFetchedRef.current) return;
  hasFetchedRef.current = true;
  fetchData().then(setData);
}, [fetchData]);
```

### Anti-Pattern 3: Missing Cleanup for Object URLs

```typescript
// BROKEN - memory leak
useEffect(() => {
  const url = URL.createObjectURL(blob);
  setImageUrl(url);
  // No cleanup - URL objects accumulate in memory
}, [blob]);
```

**Fix:** Always revoke object URLs:

```typescript
// CORRECT
useEffect(() => {
  const url = URL.createObjectURL(blob);
  setImageUrl(url);
  return () => URL.revokeObjectURL(url);
}, [blob]);
```

### Anti-Pattern 4: Async State Updates After Unmount

```typescript
// BROKEN - React warning, potential crash
useEffect(() => {
  fetchData().then(data => {
    setData(data);  // Component might be unmounted
  });
}, []);
```

**Fix:** Track mounted state:

```typescript
// CORRECT
useEffect(() => {
  let mounted = true;
  fetchData().then(data => {
    if (mounted) setData(data);
  });
  return () => { mounted = false; };
}, []);
```

---

## Deployment

Action apps are deployed to UiPath and run inside Action Center as iframes.
The app communicates with Action Center via postMessage events.

When deployed:
- `useActionContext` detects it's in an iframe and connects to Action Center
- Mock data is ignored; real task data comes from Action Center
- `completeTask()` sends the outcome back to the automation workflow
