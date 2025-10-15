'use client'

import * as React from 'react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import {
  Toast,
  ToastProvider,
  ToastViewport,
  ToastTitle,
  ToastDescription,
  ToastClose,
} from '@/components/ui/toast'
import { CheckCircle, AlertCircle, AlertTriangle, Info, X, Sparkles, Zap, Shield } from 'lucide-react'

export default function DesignSystemShowcase() {
  const [toast, setToast] = useState<{ message: string; variant: string } | null>(null)

  const showToast = (message: string, variant: string) => {
    setToast({ message, variant })
    setTimeout(() => setToast(null), 3000)
  }

  return (
    <div className="min-h-screen bg-background text-foreground p-8">
      <div className="max-w-6xl mx-auto space-y-12">
        {/* Header */}
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold text-foreground">Design System Showcase</h1>
          <p className="text-lg text-muted-foreground">
            Explore our component library with glassmorphism aesthetics and new design tokens
          </p>
        </div>

        {/* Typography Section */}
        <section className="space-y-6">
          <h2 className="text-3xl font-semibold text-foreground">Typography</h2>
          <div className="space-y-4">
            <div>
              <h3 className="text-2xl font-bold text-foreground mb-2">Heading 1</h3>
              <p className="text-base text-muted-foreground">Body text with normal weight and muted color</p>
            </div>
            <div>
              <h3 className="text-xl font-semibold text-foreground mb-2">Heading 2</h3>
              <p className="text-sm text-text-muted">Small text with additional muted styling</p>
            </div>
          </div>
        </section>

        {/* Buttons Section */}
        <section className="space-y-6">
          <h2 className="text-3xl font-semibold text-foreground">Buttons</h2>
          <Card>
            <CardHeader>
              <CardTitle>Button Variants</CardTitle>
              <CardDescription>Available button styles with different visual treatments</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex flex-wrap gap-4">
                <Button variant="default">Default</Button>
                <Button variant="primary-glow">Primary Glow</Button>
                <Button variant="glass">Glass</Button>
                <Button variant="ghost-hover">Ghost Hover</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="destructive">Destructive</Button>
                <Button variant="secondary">Secondary</Button>
              </div>

              <div className="bg-muted/30 p-4 rounded-lg">
                <p className="text-sm font-mono text-muted-foreground mb-2">Code Examples:</p>
                <pre className="text-xs bg-background p-3 rounded border overflow-x-auto">
{`<Button variant="default">Default</Button>
<Button variant="primary-glow">Primary Glow</Button>
<Button variant="glass">Glass</Button>
<Button variant="ghost-hover">Ghost Hover</Button>`}
                </pre>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Cards Section */}
        <section className="space-y-6">
          <h2 className="text-3xl font-semibold text-foreground">Cards</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card variant="default">
              <CardHeader>
                <CardTitle>Default Card</CardTitle>
                <CardDescription>Standard card component</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  This is the default card variant with standard styling.
                </p>
              </CardContent>
            </Card>

            <Card variant="glass">
              <CardHeader>
                <CardTitle>Glass Card</CardTitle>
                <CardDescription>With glassmorphism effect</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  This card features a semi-transparent background with backdrop blur.
                </p>
              </CardContent>
            </Card>

            <Card variant="gradient-border" className="md:col-span-2">
              <CardHeader>
                <CardTitle>Gradient Border Card</CardTitle>
                <CardDescription>Premium card with gradient border</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  This card features a gradient border that creates a premium, highlighted appearance.
                  Perfect for important features or call-to-action content.
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="bg-muted/30 p-4 rounded-lg">
            <p className="text-sm font-mono text-muted-foreground mb-2">Code Examples:</p>
            <pre className="text-xs bg-background p-3 rounded border overflow-x-auto">
{`<Card variant="default">
  <CardHeader>
    <CardTitle>Default Card</CardTitle>
  </CardHeader>
  <CardContent>Content here</CardContent>
</Card>

<Card variant="glass">
  <CardHeader>
    <CardTitle>Glass Card</CardTitle>
  </CardHeader>
  <CardContent>Content here</CardContent>
</Card>

<Card variant="gradient-border">
  <CardHeader>
    <CardTitle>Gradient Border</CardTitle>
  </CardHeader>
  <CardContent>Content here</CardContent>
</Card>`}
            </pre>
          </div>
        </section>

        {/* Badges Section */}
        <section className="space-y-6">
          <h2 className="text-3xl font-semibold text-foreground">Badges</h2>
          <Card>
            <CardHeader>
              <CardTitle>Badge Variants</CardTitle>
              <CardDescription>Status indicators and labels</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-3">
                <Badge>Default</Badge>
                <Badge variant="orange">
                  <Sparkles className="w-3 h-3 mr-1" />
                  Orange
                </Badge>
                <Badge variant="magenta">
                  <Zap className="w-3 h-3 mr-1" />
                  Magenta
                </Badge>
                <Badge variant="green">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Green
                </Badge>
                <Badge variant="destructive">
                  <X className="w-3 h-3 mr-1" />
                  Destructive
                </Badge>
                <Badge variant="outline">Outline</Badge>
                <Badge variant="secondary">Secondary</Badge>
              </div>

              <div className="bg-muted/30 p-4 rounded-lg">
                <p className="text-sm font-mono text-muted-foreground mb-2">Code Examples:</p>
                <pre className="text-xs bg-background p-3 rounded border overflow-x-auto">
{`<Badge>Default</Badge>
<Badge variant="orange">
  <Sparkles className="w-3 h-3 mr-1" />
  Orange
</Badge>
<Badge variant="magenta">Magenta</Badge>
<Badge variant="green">Green</Badge>
<Badge variant="destructive">Destructive</Badge>`}
                </pre>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Forms Section */}
        <section className="space-y-6">
          <h2 className="text-3xl font-semibold text-foreground">Form Elements</h2>
          <Card>
            <CardHeader>
              <CardTitle>Input Fields</CardTitle>
              <CardDescription>Text inputs and textareas with dark theme styling</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Standard Input</label>
                  <Input placeholder="Enter text here..." />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Disabled Input</label>
                  <Input placeholder="Disabled field" disabled />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <label className="text-sm font-medium">Textarea</label>
                  <Textarea
                    placeholder="Enter longer text here..."
                    rows={4}
                  />
                </div>
              </div>

              <div className="bg-muted/30 p-4 rounded-lg">
                <p className="text-sm font-mono text-muted-foreground mb-2">Code Examples:</p>
                <pre className="text-xs bg-background p-3 rounded border overflow-x-auto">
{`<Input placeholder="Enter text here..." />
<Input placeholder="Disabled field" disabled />
<Textarea
  placeholder="Enter longer text here..."
  rows={4}
/>`}
                </pre>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Alerts Section */}
        <section className="space-y-6">
          <h2 className="text-3xl font-semibold text-foreground">Alerts</h2>
          <div className="space-y-4">
            <Alert variant="success">
              <CheckCircle className="h-4 w-4" />
              <AlertTitle>Success</AlertTitle>
              <AlertDescription>
                Your changes have been saved successfully.
              </AlertDescription>
            </Alert>

            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>
                There was a problem processing your request.
              </AlertDescription>
            </Alert>

            <Alert variant="warning">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Warning</AlertTitle>
              <AlertDescription>
                Please review your input before proceeding.
              </AlertDescription>
            </Alert>

            <Alert variant="info">
              <Info className="h-4 w-4" />
              <AlertTitle>Information</AlertTitle>
              <AlertDescription>
                New features have been added to your dashboard.
              </AlertDescription>
            </Alert>
          </div>

          <div className="bg-muted/30 p-4 rounded-lg">
            <p className="text-sm font-mono text-muted-foreground mb-2">Code Examples:</p>
            <pre className="text-xs bg-background p-3 rounded border overflow-x-auto">
{`<Alert variant="success">
  <CheckCircle className="h-4 w-4" />
  <AlertTitle>Success</AlertTitle>
  <AlertDescription>Your changes saved</AlertDescription>
</Alert>

<Alert variant="destructive">
  <AlertCircle className="h-4 w-4" />
  <AlertTitle>Error</AlertTitle>
  <AlertDescription>Problem occurred</AlertDescription>
</Alert>

<Alert variant="warning">
  <AlertTriangle className="h-4 w-4" />
  <AlertTitle>Warning</AlertTitle>
  <AlertDescription>Please review input</AlertDescription>
</Alert>

<Alert variant="info">
  <Info className="h-4 w-4" />
  <AlertTitle>Information</AlertTitle>
  <AlertDescription>New features available</AlertDescription>
</Alert>`}
            </pre>
          </div>
        </section>

        {/* Toast Notifications Section */}
        <section className="space-y-6">
          <h2 className="text-3xl font-semibold text-foreground">Toast Notifications</h2>
          <Card>
            <CardHeader>
              <CardTitle>Interactive Toast Examples</CardTitle>
              <CardDescription>Click buttons to trigger toast notifications</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-3">
                <Button
                  variant="default"
                  onClick={() => showToast('Default notification', 'default')}
                >
                  Default Toast
                </Button>
                <Button
                  variant="outline"
                  onClick={() => showToast('Success! Operation completed', 'success')}
                >
                  Success Toast
                </Button>
                <Button
                  variant="outline"
                  onClick={() => showToast('Error! Something went wrong', 'destructive')}
                >
                  Error Toast
                </Button>
                <Button
                  variant="outline"
                  onClick={() => showToast('Warning! Please check', 'warning')}
                >
                  Warning Toast
                </Button>
                <Button
                  variant="outline"
                  onClick={() => showToast('Info: New update available', 'info')}
                >
                  Info Toast
                </Button>
              </div>

              <div className="bg-muted/30 p-4 rounded-lg">
                <p className="text-sm font-mono text-muted-foreground mb-2">Toast Usage:</p>
                <pre className="text-xs bg-background p-3 rounded border overflow-x-auto">
{`// Toast component usage
<ToastProvider>
  <ToastViewport />
  {/* Toasts appear here */}
</ToastProvider>

// Programmatic toast triggers
showToast('Success message', 'success')
showToast('Error message', 'destructive')
showToast('Warning message', 'warning')
showToast('Info message', 'info')`}
                </pre>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Component Summary */}
        <section className="space-y-6">
          <h2 className="text-3xl font-semibold text-foreground">Component Summary</h2>
          <Card>
            <CardHeader>
              <CardTitle>Design System v2.0</CardTitle>
              <CardDescription>
                Complete overview of available component variants and their use cases
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                <div>
                  <h3 className="font-semibold mb-2">Button Variants</h3>
                  <ul className="space-y-1 text-muted-foreground">
                    <li><strong>default:</strong> Standard primary action</li>
                    <li><strong>primary-glow:</strong> Main CTAs with blue glow</li>
                    <li><strong>glass:</strong> Secondary actions on dark backgrounds</li>
                    <li><strong>ghost-hover:</strong> Tertiary actions, navigation</li>
                  </ul>
                </div>
                <div>
                  <h3 className="font-semibold mb-2">Card Variants</h3>
                  <ul className="space-y-1 text-muted-foreground">
                    <li><strong>default:</strong> Standard content cards</li>
                    <li><strong>glass:</strong> Feature cards with glassmorphism</li>
                    <li><strong>gradient-border:</strong> Premium highlighted cards</li>
                  </ul>
                </div>
                <div>
                  <h3 className="font-semibold mb-2">Badge Variants</h3>
                  <ul className="space-y-1 text-muted-foreground">
                    <li><strong>default:</strong> Primary status indicators</li>
                    <li><strong>orange:</strong> Warning or processing status</li>
                    <li><strong>magenta:</strong> Special features, new items</li>
                    <li><strong>green:</strong> Success or completed status</li>
                  </ul>
                </div>
                <div>
                  <h3 className="font-semibold mb-2">Alert/Toast Variants</h3>
                  <ul className="space-y-1 text-muted-foreground">
                    <li><strong>success:</strong> Green for positive feedback</li>
                    <li><strong>destructive:</strong> Red for errors</li>
                    <li><strong>warning:</strong> Orange for cautions</li>
                    <li><strong>info:</strong> Blue for information</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>
      </div>

      {/* Toast Container */}
      <ToastProvider>
        <ToastViewport />
        {toast && (
          <Toast variant={toast.variant as any}>
            <div className="grid gap-1">
              <ToastTitle>
                {toast.variant === 'success' && 'Success'}
                {toast.variant === 'destructive' && 'Error'}
                {toast.variant === 'warning' && 'Warning'}
                {toast.variant === 'info' && 'Information'}
                {toast.variant === 'default' && 'Notification'}
              </ToastTitle>
              <ToastDescription>{toast.message}</ToastDescription>
            </div>
            <ToastClose />
          </Toast>
        )}
      </ToastProvider>
    </div>
  )
}