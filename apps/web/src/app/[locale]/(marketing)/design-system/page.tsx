'use client'

import * as React from 'react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  Toast,
  ToastProvider,
  ToastViewport,
  ToastTitle,
  ToastDescription,
  ToastClose,
} from '@/components/ui/toast'
import {
  CheckCircle,
  AlertCircle,
  AlertTriangle,
  Info,
  X,
  Sparkles,
  Zap,
  Shield,
  Copy,
  Palette,
  Type,
  Ruler,
  Box,
  Accessibility,
  ChevronRight,
  Code,
  Eye
} from 'lucide-react'

export default function DesignSystemPage() {
  const [copiedCode, setCopiedCode] = useState<string | null>(null)
  const [toast, setToast] = useState<{ message: string; variant: string } | null>(null)

  const copyToClipboard = async (text: string, codeId: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedCode(codeId)
      showToast('Code copied to clipboard!', 'success')
      setTimeout(() => setCopiedCode(null), 2000)
    } catch (err) {
      showToast('Failed to copy code', 'destructive')
    }
  }

  const showToast = (message: string, variant: string) => {
    setToast({ message, variant })
    setTimeout(() => setToast(null), 3000)
  }

  const CodeBlock = ({
    code,
    language = 'typescript',
    codeId
  }: {
    code: string;
    language?: string;
    codeId: string;
  }) => (
    <div className="relative">
      <pre className="text-xs bg-background border rounded-lg p-3 overflow-x-auto">
        <code className={`language-${language}`}>{code}</code>
      </pre>
      <Button
        size="sm"
        variant="ghost"
        className="absolute top-2 right-2 h-8 w-8 p-0"
        onClick={() => copyToClipboard(code, codeId)}
      >
        {copiedCode === codeId ? (
          <CheckCircle className="h-4 w-4 text-green-500" />
        ) : (
          <Copy className="h-4 w-4" />
        )}
      </Button>
    </div>
  )

  const ColorSwatch = ({
    name,
    value,
    hex,
    rgb,
    usage
  }: {
    name: string;
    value: string;
    hex?: string;
    rgb?: string;
    usage: string;
  }) => (
    <div className="flex items-center space-x-4 p-3 rounded-lg border bg-card">
      <div
        className="w-12 h-12 rounded-md border-2 border-border"
        style={{ backgroundColor: value }}
      />
      <div className="flex-1">
        <h4 className="font-medium">{name}</h4>
        <p className="text-xs text-muted-foreground">{usage}</p>
        <div className="flex gap-2 mt-1">
          {hex && <code className="text-xs bg-muted px-1 rounded">{hex}</code>}
          {rgb && <code className="text-xs bg-muted px-1 rounded">{rgb}</code>}
        </div>
      </div>
    </div>
  )

  const ComponentShowcase = ({
    title,
    description,
    children,
    code
  }: {
    title: string;
    description: string;
    children: React.ReactNode;
    code: string;
  }) => {
    const codeId = title.toLowerCase().replace(/\s+/g, '-')

    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Box className="h-5 w-5" />
            {title}
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-4 bg-background rounded-lg border min-h-[60px] flex items-center justify-center">
            {children}
          </div>
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-mono text-muted-foreground">Code Example:</p>
              <Button
                size="sm"
                variant="ghost"
                className="h-8 w-8 p-0"
                onClick={() => copyToClipboard(code, codeId)}
              >
                {copiedCode === codeId ? (
                  <CheckCircle className="h-4 w-4 text-green-500" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </Button>
            </div>
            <CodeBlock code={code} codeId={codeId} />
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="container mx-auto py-12 px-4 max-w-7xl">
        {/* Hero Section */}
        <div className="text-center space-y-6 mb-16">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="h-12 w-12 bg-primary rounded-lg flex items-center justify-center">
              <Palette className="h-6 w-6 text-primary-foreground" />
            </div>
            <Badge variant="outline" className="text-sm">v2.0</Badge>
          </div>
          <h1 className="text-4xl md:text-6xl font-bold text-foreground">
            Design System v2.0
          </h1>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
            Complete design tokens, component library, and usage guidelines for Executive AI Advisor.
            Built with glassmorphism aesthetics and accessibility-first principles.
          </p>
          <div className="flex items-center justify-center gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <Accessibility className="h-4 w-4" />
              WCAG 2.1 AA Compliant
            </div>
            <div className="flex items-center gap-1">
              <Code className="h-4 w-4" />
              TypeScript
            </div>
            <div className="flex items-center gap-1">
              <Eye className="h-4 w-4" />
              Copy & Paste Ready
            </div>
          </div>
        </div>

        {/* Color Palette Section */}
        <section className="space-y-8 mb-16">
          <div className="flex items-center gap-3 mb-6">
            <Palette className="h-6 w-6 text-primary" />
            <h2 className="text-3xl font-bold">Color Palette</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <ColorSwatch
              name="Primary Background"
              value="rgb(3, 7, 18)"
              hex="#030712"
              rgb="rgb(3, 7, 18)"
              usage="Main dark background"
            />
            <ColorSwatch
              name="Primary Blue"
              value="rgb(37, 99, 235)"
              hex="#2563EB"
              rgb="rgb(37, 99, 235)"
              usage="Primary CTAs and interactive elements"
            />
            <ColorSwatch
              name="Primary Text"
              value="rgb(255, 255, 255)"
              hex="#FFFFFF"
              rgb="rgb(255, 255, 255)"
              usage="Headings and primary content"
            />
            <ColorSwatch
              name="Secondary Text"
              value="rgb(209, 213, 219)"
              hex="#D1D5DB"
              rgb="rgb(209, 213, 219)"
              usage="Body text and descriptions"
            />
            <ColorSwatch
              name="Card Background"
              value="rgba(255, 255, 255, 0.05)"
              usage="Glassmorphism cards"
            />
            <ColorSwatch
              name="Card Border"
              value="rgba(255, 255, 255, 0.1)"
              usage="Semi-transparent borders"
            />
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Tailwind CSS Classes</CardTitle>
              <CardDescription>How to use colors in your components</CardDescription>
            </CardHeader>
            <CardContent>
              <CodeBlock
                code={`<!-- Background Colors -->
<div className="bg-background">Main background</div>
<div className="bg-card">Glass card background</div>

<!-- Text Colors -->
<h1 className="text-primary">Primary text (white)</h1>
<p className="text-secondary">Secondary text (gray-300)</p>
<p className="text-muted">Muted text (gray-400)</p>

<!-- Interactive Colors -->
<button className="bg-primary hover:bg-primaryHover">Primary button</button>
<button className="border-border">Bordered element</button>`}
                codeId="color-classes"
              />
            </CardContent>
          </Card>
        </section>

        {/* Typography Section */}
        <section className="space-y-8 mb-16">
          <div className="flex items-center gap-3 mb-6">
            <Type className="h-6 w-6 text-primary" />
            <h2 className="text-3xl font-bold">Typography</h2>
          </div>

          <div className="space-y-6">
            <div className="p-6 bg-card rounded-lg border">
              <h1 className="text-4xl md:text-6xl font-bold mb-4">Heading 1</h1>
              <p className="text-sm text-muted-foreground">4.5rem (72px) • Bold • Hero headings</p>
            </div>

            <div className="p-6 bg-card rounded-lg border">
              <h2 className="text-3xl md:text-5xl font-bold mb-4">Heading 2</h2>
              <p className="text-sm text-muted-foreground">3rem (48px) • Bold • Section headings</p>
            </div>

            <div className="p-6 bg-card rounded-lg border">
              <h3 className="text-xl font-semibold mb-4">Heading 3</h3>
              <p className="text-sm text-muted-foreground">1.25rem (20px) • Semibold • Card titles</p>
            </div>

            <div className="p-6 bg-card rounded-lg border">
              <p className="text-lg mb-2">Body Large</p>
              <p className="text-sm text-muted-foreground">1.5rem (24px) • Regular • Hero descriptions</p>
            </div>

            <div className="p-6 bg-card rounded-lg border">
              <p className="text-base mb-2">Body Text</p>
              <p className="text-sm text-muted-foreground">1rem (16px) • Regular • Standard content</p>
            </div>

            <div className="p-6 bg-card rounded-lg border">
              <p className="text-sm mb-2">Small Text</p>
              <p className="text-xs text-muted-foreground">0.875rem (14px) • Medium • Buttons and UI elements</p>
            </div>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Typography Classes</CardTitle>
              <CardDescription>Tailwind CSS typography utilities</CardDescription>
            </CardHeader>
            <CardContent>
              <CodeBlock
                code={`<!-- Font Sizes -->
<h1 className="text-4xl md:text-6xl">Hero heading</h1>
<h2 className="text-3xl md:text-5xl">Section heading</h2>
<h3 className="text-xl font-semibold">Card title</h3>
<p className="text-lg">Body large</p>
<p className="text-base">Body text</p>
<p className="text-sm">Small text</p>

<!-- Font Weights -->
<span className="font-bold">Bold (700)</span>
<span className="font-semibold">Semibold (600)</span>
<span className="font-medium">Medium (500)</span>
<span className="font-normal">Regular (400)</span>`}
                codeId="typography-classes"
              />
            </CardContent>
          </Card>
        </section>

        {/* Spacing Section */}
        <section className="space-y-8 mb-16">
          <div className="flex items-center gap-3 mb-6">
            <Ruler className="h-6 w-6 text-primary" />
            <h2 className="text-3xl font-bold">Spacing System</h2>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>4px Grid System</CardTitle>
              <CardDescription>All spacing is based on a 4px grid for consistency</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
                <div className="text-center">
                  <div className="h-8 bg-primary rounded mb-2"></div>
                  <p className="text-xs">8px</p>
                  <code className="text-xs text-muted-foreground">2</code>
                </div>
                <div className="text-center">
                  <div className="h-12 bg-primary rounded mb-2"></div>
                  <p className="text-xs">12px</p>
                  <code className="text-xs text-muted-foreground">3</code>
                </div>
                <div className="text-center">
                  <div className="h-16 bg-primary rounded mb-2"></div>
                  <p className="text-xs">16px</p>
                  <code className="text-xs text-muted-foreground">4</code>
                </div>
                <div className="text-center">
                  <div className="h-24 bg-primary rounded mb-2"></div>
                  <p className="text-xs">24px</p>
                  <code className="text-xs text-muted-foreground">6</code>
                </div>
                <div className="text-center">
                  <div className="h-32 bg-primary rounded mb-2"></div>
                  <p className="text-xs">32px</p>
                  <code className="text-xs text-muted-foreground">8</code>
                </div>
              </div>

              <CodeBlock
                code={`<!-- Spacing Classes -->
<div className="p-2">8px padding</div>
<div className="p-3">12px padding</div>
<div className="p-4">16px padding</div>
<div className="p-6">24px padding</div>
<div className="p-8">32px padding</div>

<!-- Gap for Flexbox/Grid -->
<div className="gap-2">8px gap</div>
<div className="gap-4">16px gap</div>
<div className="gap-6">24px gap</div>

<!-- Margins -->
<div className="mb-6">24px bottom margin</div>
<div className="mt-8">32px top margin</div>`}
                codeId="spacing-classes"
              />
            </CardContent>
          </Card>
        </section>

        {/* Components Section */}
        <section className="space-y-8 mb-16">
          <div className="flex items-center gap-3 mb-6">
            <Box className="h-6 w-6 text-primary" />
            <h2 className="text-3xl font-bold">Components</h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Buttons */}
            <ComponentShowcase
              title="Buttons"
              description="Primary interactive elements with multiple variants"
              code={`<Button variant="default">Default</Button>
<Button variant="primary-glow">Primary Glow</Button>
<Button variant="glass">Glass</Button>
<Button variant="ghost">Ghost</Button>
<Button variant="outline">Outline</Button>
<Button variant="destructive">Destructive</Button>`}
            >
              <div className="flex flex-wrap gap-3">
                <Button variant="default">Default</Button>
                <Button variant="primary-glow">Primary Glow</Button>
                <Button variant="glass">Glass</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="destructive">Destructive</Button>
              </div>
            </ComponentShowcase>

            {/* Cards */}
            <ComponentShowcase
              title="Cards"
              description="Content containers with glassmorphism effects"
              code={`<Card variant="default">Default Card</Card>
<Card variant="glass">Glass Card</Card>
<Card variant="gradient-border">Gradient Border</Card>`}
            >
              <div className="flex flex-wrap gap-3">
                <Card variant="default" className="p-4">
                  <p className="text-sm">Default</p>
                </Card>
                <Card variant="glass" className="p-4">
                  <p className="text-sm">Glass</p>
                </Card>
                <Card variant="gradient-border" className="p-4">
                  <p className="text-sm">Gradient</p>
                </Card>
              </div>
            </ComponentShowcase>

            {/* Badges */}
            <ComponentShowcase
              title="Badges"
              description="Status indicators and labels"
              code={`<Badge>Default</Badge>
<Badge variant="orange">Orange</Badge>
<Badge variant="magenta">Magenta</Badge>
<Badge variant="green">Green</Badge>
<Badge variant="destructive">Destructive</Badge>`}
            >
              <div className="flex flex-wrap gap-2">
                <Badge>Default</Badge>
                <Badge variant="orange">Orange</Badge>
                <Badge variant="magenta">Magenta</Badge>
                <Badge variant="green">Green</Badge>
                <Badge variant="destructive">Destructive</Badge>
              </div>
            </ComponentShowcase>

            {/* Form Elements */}
            <ComponentShowcase
              title="Form Elements"
              description="Input fields and form controls"
              code={`<Input placeholder="Enter text..." />
<Textarea placeholder="Enter message..." rows={3} />
<Select>
  <SelectTrigger>
    <SelectValue placeholder="Choose option" />
  </SelectTrigger>
  <SelectContent>
    <SelectItem value="option1">Option 1</SelectItem>
  </SelectContent>
</Select>`}
            >
              <div className="flex flex-col gap-3 w-full">
                <Input placeholder="Enter text..." />
                <Textarea placeholder="Enter message..." rows={3} />
                <Select>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose option" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="option1">Option 1</SelectItem>
                    <SelectItem value="option2">Option 2</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </ComponentShowcase>

            {/* Alerts */}
            <ComponentShowcase
              title="Alerts"
              description="Information and feedback messages"
              code={`<Alert variant="success">Success message</Alert>
<Alert variant="destructive">Error message</Alert>
<Alert variant="warning">Warning message</Alert>
<Alert variant="info">Info message</Alert>`}
            >
              <div className="flex flex-col gap-3 w-full">
                <Alert variant="success">
                  <CheckCircle className="h-4 w-4" />
                  <AlertTitle>Success</AlertTitle>
                  <AlertDescription>Changes saved successfully</AlertDescription>
                </Alert>
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Error</AlertTitle>
                  <AlertDescription>Something went wrong</AlertDescription>
                </Alert>
              </div>
            </ComponentShowcase>

            {/* Progress & Skeleton */}
            <ComponentShowcase
              title="Loading States"
              description="Progress indicators and skeleton loaders"
              code={`<Progress value={75} />
<Skeleton className="h-4 w-full" />
<Skeleton className="h-10 w-10 rounded-full" />`}
            >
              <div className="flex flex-col gap-3 w-full">
                <Progress value={75} />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-10 w-10 rounded-full" />
              </div>
            </ComponentShowcase>
          </div>
        </section>

        {/* Accessibility Section */}
        <section className="space-y-8 mb-16">
          <div className="flex items-center gap-3 mb-6">
            <Accessibility className="h-6 w-6 text-primary" />
            <h2 className="text-3xl font-bold">Accessibility</h2>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>WCAG 2.1 Level AA Compliance</CardTitle>
              <CardDescription>Our design system meets accessibility standards</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="font-semibold mb-3 flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    Color Contrast
                  </h3>
                  <ul className="space-y-1 text-sm text-muted-foreground">
                    <li>• Normal text: ≥4.5:1 contrast ratio</li>
                    <li>• Large text: ≥3:1 contrast ratio</li>
                    <li>• All combinations validated</li>
                  </ul>
                </div>
                <div>
                  <h3 className="font-semibold mb-3 flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    Keyboard Navigation
                  </h3>
                  <ul className="space-y-1 text-sm text-muted-foreground">
                    <li>• Logical tab order maintained</li>
                    <li>• Visible focus indicators</li>
                    <li>• All functionality accessible via keyboard</li>
                  </ul>
                </div>
                <div>
                  <h3 className="font-semibold mb-3 flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    Screen Reader Support
                  </h3>
                  <ul className="space-y-1 text-sm text-muted-foreground">
                    <li>• Semantic HTML elements</li>
                    <li>• ARIA labels where needed</li>
                    <li>• Alt text for meaningful images</li>
                  </ul>
                </div>
                <div>
                  <h3 className="font-semibold mb-3 flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    Motion Preferences
                  </h3>
                  <ul className="space-y-1 text-sm text-muted-foreground">
                    <li>• Respects prefers-reduced-motion</li>
                    <li>• No essential content in animations</li>
                    <li>• Smooth transitions under 500ms</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Quick Reference */}
        <section className="space-y-8">
          <h2 className="text-3xl font-bold mb-6">Quick Reference</h2>

          <Card>
            <CardHeader>
              <CardTitle>Design System Guidelines</CardTitle>
              <CardDescription>Key principles and usage patterns</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <h3 className="font-semibold">✅ Do's</h3>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    <li>• Use glassmorphism for cards and modals</li>
                    <li>• Apply primary blue for main CTAs</li>
                    <li>• Maintain 4.5:1 contrast ratios</li>
                    <li>• Use semantic color classes</li>
                    <li>• Test keyboard navigation</li>
                    <li>• Include alt text for images</li>
                  </ul>
                </div>
                <div className="space-y-2">
                  <h3 className="font-semibold">❌ Don'ts</h3>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    <li>• Overuse glassmorphism effects</li>
                    <li>• Use primary blue for every button</li>
                    <li>• Hardcode colors in components</li>
                    <li>• Create animations over 500ms</li>
                    <li>• Use gray text on gray backgrounds</li>
                    <li>• Skip focus states on interactive elements</li>
                  </ul>
                </div>
                <div className="space-y-2">
                  <h3 className="font-semibold">📚 Resources</h3>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    <li>• <a href="/docs/design-system" className="text-primary hover:underline">Full Documentation</a></li>
                    <li>• <a href="/docs/design-tokens.json" className="text-primary hover:underline">Design Tokens (JSON)</a></li>
                    <li>• <a href="/docs/CONTRIBUTING.md" className="text-primary hover:underline">Contributing Guidelines</a></li>
                    <li>• <a href="/docs/design-system/color-palette.md" className="text-primary hover:underline">Color Reference</a></li>
                    <li>• <a href="/docs/design-system/typography.md" className="text-primary hover:underline">Typography Guide</a></li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Footer */}
        <footer className="mt-16 pt-8 border-t text-center text-sm text-muted-foreground">
          <p>Design System v2.0 • Executive AI Advisor • Built with Next.js 15, TypeScript, and Tailwind CSS v4</p>
          <div className="flex items-center justify-center gap-4 mt-2">
            <span>WCAG 2.1 AA Compliant</span>
            <span>•</span>
            <span>Performance Optimized</span>
            <span>•</span>
            <span>Copy & Paste Ready</span>
          </div>
        </footer>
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