# Component Guidelines

This document provides detailed guidelines for using and creating components in the Executive AI Advisor design system v2.0.

## Table of Contents

- [Core Components](#core-components)
  - [Button](#button)
  - [Card](#card)
  - [Badge](#badge)
  - [Form Elements](#form-elements)
  - [Alert & Toast](#alert--toast)
  - [Modal & Dialog](#modal--dialog)
- [Layout Components](#layout-components)
  - [Container](#container)
  - [Grid & Flexbox](#grid--flexbox)
- [Interactive Components](#interactive-components)
  - [Tabs](#tabs)
  - [Accordion](#accordion)
  - [Dropdown](#dropdown)
- [Loading States](#loading-states)
  - [Progress](#progress)
  - [Skeleton](#skeleton)
  - [Spinner](#spinner)
- [Component Best Practices](#component-best-practices)
- [Anti-Patterns](#anti-patterns)

## Core Components

### Button

The primary interactive element for user actions.

#### Variants

| Variant | Usage | Visual Style |
|---------|-------|--------------|
| `default` | Primary CTAs, most important actions | Solid blue background |
| `primary-glow` | Featured actions, main CTAs | Blue with glow effect |
| `glass` | Secondary actions on dark backgrounds | Semi-transparent with blur |
| `ghost` | Tertiary actions, navigation | Transparent with hover state |
| `outline` | Secondary actions, alternative to primary | Bordered with transparent background |
| `destructive` | Dangerous actions (delete, remove) | Red background |
| `secondary` | Alternative primary action | Gray background |

#### Sizes

| Size | Usage | Padding | Font Size |
|------|-------|---------|-----------|
| `sm` | Compact areas, tables | `0.375rem 0.75rem` | `0.875rem` |
| `default` | Standard buttons | `0.5rem 2rem` | `0.875rem` |
| `lg` | Prominent CTAs | `0.75rem 2.5rem` | `1rem` |

#### Usage Examples

```typescript
import { Button } from '@/components/ui/button'

// Primary action
<Button variant="default" size="lg">
  Get Started
</Button>

// Secondary action
<Button variant="glass">
  Learn More
</Button>

// Dangerous action
<Button variant="destructive" size="sm">
  Delete
</Button>

// Icon button
<Button variant="ghost" size="sm">
  <Settings className="h-4 w-4" />
</Button>

// Disabled state
<Button variant="default" disabled>
  Processing...
</Button>

// Loading state
<Button variant="default" disabled>
  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
  Loading
</Button>
```

#### Accessibility Guidelines

- Always provide descriptive text for icon-only buttons using `aria-label`
- Ensure sufficient color contrast (4.5:1 minimum)
- Include focus states visible to keyboard users
- Don't rely on color alone to convey button state

```typescript
// ✅ Good - Icon button with accessibility
<Button
  variant="ghost"
  size="sm"
  onClick={toggleSettings}
  aria-label="Toggle settings panel"
>
  <Settings className="h-4 w-4" />
</Button>

// ✅ Good - Button with loading state
<Button
  variant="default"
  disabled={isLoading}
  aria-describedby="loading-status"
>
  {isLoading ? (
    <>
      <Loader2 className="h-4 w-4 mr-2 animate-spin" aria-hidden="true" />
      Processing
    </>
  ) : (
    'Submit'
  )}
  {isLoading && (
    <span id="loading-status" className="sr-only">
      Processing your request
    </span>
  )}
</Button>
```

#### When to Use

- **Use Button** for primary actions, navigation, and form submissions
- **Use Link** for navigation to other pages (even if styled like a button)
- **Don't use Button** for passive content or decorative elements

### Card

Flexible content containers with glassmorphism effects.

#### Variants

| Variant | Usage | Visual Style |
|---------|-------|--------------|
| `default` | Standard content areas | Solid background with border |
| `glass` | Feature cards, overlays | Semi-transparent with backdrop blur |
| `gradient-border` | Highlighted features, premium content | Gradient border effect |

#### Anatomy

```typescript
<Card variant="glass">
  <CardHeader>
    <CardTitle>Card Title</CardTitle>
    <CardDescription>Optional description</CardDescription>
  </CardHeader>
  <CardContent>
    Main content goes here
  </CardContent>
  <CardFooter>
    Optional footer content
  </CardFooter>
</Card>
```

#### Usage Examples

```typescript
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'

// Feature card
<Card variant="glass" className="hover:bg-cardHover transition-colors">
  <CardHeader>
    <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
      <Shield className="h-6 w-6 text-primary" />
    </div>
    <CardTitle>Enterprise Security</CardTitle>
    <CardDescription>
      Bank-grade encryption for your data
    </CardDescription>
  </CardHeader>
  <CardContent>
    <p className="text-sm text-muted-foreground">
      Advanced security measures protect your sensitive information...
    </p>
  </CardContent>
</Card>

// Content card
<Card variant="default">
  <CardHeader>
    <CardTitle>Recent Documents</CardTitle>
  </CardHeader>
  <CardContent>
    <div className="space-y-3">
      {/* Document list */}
    </div>
  </CardContent>
</Card>

// Highlighted card
<Card variant="gradient-border">
  <CardHeader>
    <CardTitle>Featured Plan</CardTitle>
    <CardDescription>Most popular choice</CardDescription>
  </CardHeader>
  <CardContent>
    {/* Plan details */}
  </CardContent>
</Card>
```

#### Best Practices

- Use consistent padding and spacing within cards
- Include clear visual hierarchy with headings and descriptions
- Add hover states for interactive cards
- Ensure sufficient contrast between text and background
- Use glass variant for overlay cards on dark backgrounds

#### Accessibility Guidelines

- Use semantic heading structure within cards
- Ensure interactive elements within cards are keyboard accessible
- Provide descriptive titles and descriptions
- Maintain focus management for interactive cards

### Badge

Small status indicators and labels.

#### Variants

| Variant | Usage | Color |
|---------|-------|-------|
| `default` | General status labels | Primary blue |
| `orange` | Warning or processing status | Orange |
| `magenta` | Special features, new items | Magenta |
| `green` | Success or completed status | Green |
| `destructive` | Error or failed status | Red |
| `outline` | Subtle labels | Outlined |
| `secondary` | Alternative to default | Gray |

#### Usage Examples

```typescript
import { Badge } from '@/components/ui/badge'
import { CheckCircle, AlertCircle, Sparkles } from 'lucide-react'

// Status badges
<Badge>Active</Badge>
<Badge variant="green">
  <CheckCircle className="w-3 h-3 mr-1" />
  Completed
</Badge>
<Badge variant="destructive">
  <AlertCircle className="w-3 h-3 mr-1" />
  Error
</Badge>

// Feature badges
<Badge variant="orange">
  <Sparkles className="w-3 h-3 mr-1" />
  New Feature
</Badge>
<Badge variant="magenta">Premium</Badge>

// Simple labels
<Badge variant="outline">Beta</Badge>
<Badge variant="secondary">Archived</Badge>
```

#### Best Practices

- Keep badge text short and descriptive
- Use icons to reinforce meaning when appropriate
- Choose colors that align with semantic meaning
- Don't rely on color alone - include text and icons

### Form Elements

Input components for data collection and user interaction.

#### Input

```typescript
import { Input } from '@/components/ui/input'

// Standard input
<Input
  type="text"
  placeholder="Enter your name"
  value={value}
  onChange={(e) => setValue(e.target.value)}
/>

// With validation
<Input
  type="email"
  placeholder="Email address"
  className={error ? 'border-destructive' : ''}
  aria-invalid={error ? 'true' : 'false'}
  aria-describedby={error ? 'email-error' : undefined}
/>
{error && (
  <p id="email-error" className="text-sm text-destructive">
    {error}
  </p>
)}

// Specialized inputs
<Input type="password" placeholder="Password" />
<Input type="search" placeholder="Search..." />
<Input type="number" placeholder="Quantity" />
```

#### Textarea

```typescript
import { Textarea } from '@/components/ui/textarea'

<Textarea
  placeholder="Enter your message..."
  rows={4}
  value={message}
  onChange={(e) => setMessage(e.target.value)}
  className="resize-none"
/>
```

#### Select

```typescript
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

<Select value={selected} onValueChange={setSelected}>
  <SelectTrigger>
    <SelectValue placeholder="Choose a plan" />
  </SelectTrigger>
  <SelectContent>
    <SelectItem value="free">Free Plan</SelectItem>
    <SelectItem value="pro">Professional Plan</SelectItem>
    <SelectItem value="enterprise">Enterprise Plan</SelectItem>
  </SelectContent>
</Select>
```

#### Form Best Practices

- Always associate labels with form controls
- Provide clear validation messages
- Use appropriate input types for better mobile experience
- Group related form elements
- Ensure keyboard navigation works properly
- Test with screen readers

```typescript
// ✅ Good form structure
<form onSubmit={handleSubmit} className="space-y-6">
  <div className="space-y-2">
    <label htmlFor="email" className="text-sm font-medium">
      Email Address
    </label>
    <Input
      id="email"
      type="email"
      placeholder="your@email.com"
      aria-describedby="email-help"
      required
    />
    <p id="email-help" className="text-xs text-muted-foreground">
      We'll never share your email with anyone else.
    </p>
  </div>

  <div className="space-y-2">
    <label htmlFor="password" className="text-sm font-medium">
      Password
    </label>
    <Input
      id="password"
      type="password"
      placeholder="Enter password"
      aria-describedby="password-help"
      required
    />
    <p id="password-help" className="text-xs text-muted-foreground">
      Must be at least 8 characters long.
    </p>
  </div>

  <Button type="submit" className="w-full">
    Create Account
  </Button>
</form>
```

### Alert & Toast

Feedback components for displaying messages to users.

#### Alert Variants

| Variant | Usage | Icon | Color |
|---------|-------|------|-------|
| `default` | General information | Info | Blue |
| `success` | Success confirmation | CheckCircle | Green |
| `warning` | Warning messages | AlertTriangle | Orange |
| `destructive` | Error messages | AlertCircle | Red |

#### Alert Usage

```typescript
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { CheckCircle, AlertCircle, AlertTriangle, Info } from 'lucide-react'

// Success alert
<Alert variant="success">
  <CheckCircle className="h-4 w-4" />
  <AlertTitle>Success</AlertTitle>
  <AlertDescription>
    Your changes have been saved successfully.
  </AlertDescription>
</Alert>

// Error alert
<Alert variant="destructive">
  <AlertCircle className="h-4 w-4" />
  <AlertTitle>Error</AlertTitle>
  <AlertDescription>
    There was a problem processing your request. Please try again.
  </AlertDescription>
</Alert>

// Warning alert
<Alert variant="warning">
  <AlertTriangle className="h-4 w-4" />
  <AlertTitle>Warning</AlertTitle>
  <AlertDescription>
    Please review your input before proceeding.
  </AlertDescription>
</Alert>
```

#### Toast Usage

```typescript
import { useToast } from '@/components/ui/use-toast'

function MyComponent() {
  const { toast } = useToast()

  const showToast = () => {
    toast({
      title: "Success!",
      description: "Your profile has been updated.",
    })
  }

  return (
    <Button onClick={showToast}>
      Show Toast
    </Button>
  )
}
```

#### Best Practices

- Use alerts for persistent, important messages
- Use toasts for temporary, non-critical feedback
- Include clear actions when appropriate
- Don't overwhelm users with too many notifications
- Provide clear ways to dismiss notifications

### Modal & Dialog

Overlay components for focused interactions.

#### Dialog Usage

```typescript
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'

<Dialog>
  <DialogTrigger asChild>
    <Button variant="outline">Open Dialog</Button>
  </DialogTrigger>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>Are you sure?</DialogTitle>
      <DialogDescription>
        This action cannot be undone. This will permanently delete your account
        and remove your data from our servers.
      </DialogDescription>
    </DialogHeader>
    <div className="flex justify-end gap-3 mt-6">
      <Button variant="outline" onClick={handleCancel}>
        Cancel
      </Button>
      <Button variant="destructive" onClick={handleConfirm}>
        Delete Account
      </Button>
    </div>
  </DialogContent>
</Dialog>
```

#### Best Practices

- Use clear, descriptive titles
- Provide context in descriptions
- Include clear actions (confirm/cancel)
- Ensure keyboard accessibility (Escape to close)
- Manage focus properly when opened/closed
- Don't nest modals

## Layout Components

### Container

Responsive container for consistent page layout.

```typescript
// Standard container
<div className="container mx-auto px-4">
  <h1>Page Title</h1>
  <p>Page content</p>
</div>

// With max width
<div className="container mx-auto px-4 max-w-4xl">
  <article>
    {/* Content */}
  </article>
</div>
```

### Grid & Flexbox

#### Grid System

```typescript
// Responsive grid
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
  <Card>Item 1</Card>
  <Card>Item 2</Card>
  <Card>Item 3</Card>
</div>

// Auto-fit grid
<div className="grid grid-cols-[repeat(auto-fit,minmax(250px,1fr))] gap-4">
  {items.map(item => (
    <Card key={item.id}>{item.title}</Card>
  ))}
</div>
```

#### Flexbox Layout

```typescript
// Navigation layout
<nav className="flex items-center justify-between p-4">
  <div className="flex items-center gap-4">
    <Logo />
    <NavigationLinks />
  </div>
  <div className="flex items-center gap-3">
    <Button variant="ghost">Sign In</Button>
    <Button>Get Started</Button>
  </div>
</nav>

// Card layout
<Card className="p-6">
  <div className="flex items-start gap-4">
    <div className="flex-shrink-0">
      <Icon className="h-6 w-6 text-primary" />
    </div>
    <div className="flex-1">
      <h3 className="font-semibold mb-2">Feature Title</h3>
      <p className="text-sm text-muted-foreground">
        Feature description goes here
      </p>
    </div>
  </div>
</Card>
```

## Interactive Components

### Tabs

Organize content into selectable sections.

```typescript
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

<Tabs defaultValue="overview" className="w-full">
  <TabsList className="grid w-full grid-cols-3">
    <TabsTrigger value="overview">Overview</TabsTrigger>
    <TabsTrigger value="features">Features</TabsTrigger>
    <TabsTrigger value="pricing">Pricing</TabsTrigger>
  </TabsList>
  <TabsContent value="overview" className="space-y-4">
    <h3 className="text-lg font-semibold">Overview</h3>
    <p>Content for overview tab...</p>
  </TabsContent>
  <TabsContent value="features" className="space-y-4">
    <h3 className="text-lg font-semibold">Features</h3>
    <p>Content for features tab...</p>
  </TabsContent>
  <TabsContent value="pricing" className="space-y-4">
    <h3 className="text-lg font-semibold">Pricing</h3>
    <p>Content for pricing tab...</p>
  </TabsContent>
</Tabs>
```

### Accordion

Expandable/collapsible content sections.

```typescript
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'

<Accordion type="single" collapsible className="w-full">
  <AccordionItem value="item-1">
    <AccordionTrigger>What is Executive AI Advisor?</AccordionTrigger>
    <AccordionContent>
      Executive AI Advisor is an advanced AI-powered platform that helps...
    </AccordionContent>
  </AccordionItem>
  <AccordionItem value="item-2">
    <AccordionTrigger>How does it work?</AccordionTrigger>
    <AccordionContent>
      Our platform uses cutting-edge language models to analyze...
    </AccordionContent>
  </AccordionItem>
</Accordion>
```

## Loading States

### Progress

Show progress for ongoing operations.

```typescript
import { Progress } from '@/components/ui/progress'

// Determinate progress
<Progress value={75} className="w-full" />

// With label
<div className="space-y-2">
  <div className="flex justify-between text-sm">
    <span>Upload Progress</span>
    <span>{progress}%</span>
  </div>
  <Progress value={progress} />
</div>

// Indeterminate (animated)
<Progress className="w-full" />
```

### Skeleton

Placeholder content while loading.

```typescript
import { Skeleton } from '@/components/ui/skeleton'

// Card skeleton
<Card>
  <CardHeader>
    <Skeleton className="h-4 w-2/3" />
    <Skeleton className="h-3 w-1/2" />
  </CardHeader>
  <CardContent>
    <Skeleton className="h-3 w-full mb-2" />
    <Skeleton className="h-3 w-full mb-2" />
    <Skeleton className="h-3 w-3/4" />
  </CardContent>
</Card>

// List skeleton
<div className="space-y-3">
  {[1, 2, 3].map((i) => (
    <div key={i} className="flex items-center space-x-4">
      <Skeleton className="h-10 w-10 rounded-full" />
      <div className="space-y-2">
        <Skeleton className="h-4 w-[250px]" />
        <Skeleton className="h-3 w-[200px]" />
      </div>
    </div>
  ))}
</div>
```

## Component Best Practices

### 1. Consistency

- Use established variants and props
- Follow naming conventions
- Maintain consistent spacing and sizing
- Use design tokens for all styling

### 2. Accessibility

- Test with keyboard navigation
- Verify screen reader compatibility
- Ensure color contrast compliance
- Provide alternative text for images
- Use semantic HTML elements

### 3. Performance

- Lazy load heavy components
- Optimize re-renders with React.memo
- Use appropriate loading states
- Minimize prop drilling

### 4. User Experience

- Provide clear feedback for actions
- Include appropriate loading states
- Handle edge cases gracefully
- Design for mobile-first responsive layouts

## Anti-Patterns

### ❌ Don't Do This

```typescript
// Hardcoded colors
<div style={{ backgroundColor: '#2563EB' }}>
  <Button style={{ color: '#FFFFFF' }}>Click me</Button>
</div>

// Inconsistent spacing
<div className="p-3 mb-5">
  <div className="p-7">Content</div>
</div>

// Missing accessibility
<button onClick={handleClick}>
  <Icon />
</button>

// Complex conditional rendering
return (
  <div>
    {isLoading && <LoadingSpinner />}
    {!isLoading && data && data.length > 0 && !error && (
      <DataList items={data} />
    )}
    {!isLoading && !data && error && <ErrorMessage error={error} />}
    {!isLoading && !data && !error && <EmptyState />}
  </div>
)
```

### ✅ Do This Instead

```typescript
// Use design tokens
<div className="bg-primary">
  <Button variant="default">Click me</Button>
</div>

// Consistent spacing
<div className="p-4 mb-6">
  <div className="p-6">Content</div>
</div>

// Accessible button
<button
  onClick={handleClick}
  aria-label="Close dialog"
  className="p-2 rounded hover:bg-accent"
>
  <XIcon />
</button>

// Clear component states
const renderContent = () => {
  if (isLoading) return <LoadingSpinner />
  if (error) return <ErrorMessage error={error} />
  if (!data?.length) return <EmptyState />
  return <DataList items={data} />
}

return <div>{renderContent()}</div>
```

---

These guidelines ensure consistency, accessibility, and maintainability across all components in the Executive AI Advisor design system.