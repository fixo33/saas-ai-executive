# Performance Budget

## Overview

This document defines the performance budgets and targets for the Asistente Ejecutivo IA application. These budgets are based on Story 6.9 requirements and industry best practices for optimal user experience.

**Created:** October 16, 2025
**Version:** 1.0
**Applies to:** Production environment (apps/web)

## Bundle Size Budgets

### JavaScript Bundles
- **Initial JS Bundle:** < 200 KB (gzipped) ✅
- **Shared JS Chunks:** < 150 KB (gzipped total) ✅
- **Route-specific JS:** < 100 KB (gzipped per route)

### CSS Bundles
- **Total CSS Bundle:** < 50 KB (gzipped) ✅ (Current: ~13KB)
- **Critical CSS:** < 14 KB (inlined) ⚠️ (Needs implementation)
- **Non-critical CSS:** Deferred loading

### Total Page Weight
- **Initial Load:** < 500 KB ✅ (Current: ~169KB for landing)
- **Subsequent Routes:** < 300 KB

### Image Assets
- **Hero Images:** < 100 KB (compressed)
- **Icon Images:** < 10 KB (SVG preferred)
- **All Images:** Modern formats (WebP, AVIF, SVG) ✅

## Core Web Vitals Budgets

### Performance Metrics
- **Performance Score:** ≥90 (desktop), ≥85 (mobile)
- **First Contentful Paint (FCP):** ≤2.0s
- **Largest Contentful Paint (LCP):** ≤2.5s
- **Cumulative Layout Shift (CLS):** <0.1
- **Total Blocking Time (TBT):** <300ms
- **Speed Index (SI):** <3.0s

### Interaction Metrics
- **Time to Interactive (TTI):** <3.5s
- **First Input Delay (FID):** <100ms

## Lighthouse Score Budgets

### Target Scores
- **Performance:** ≥90 (desktop), ≥85 (mobile)
- **Accessibility:** ≥95 ✅ (Validated in Story 6.8)
- **Best Practices:** ≥95
- **SEO:** 100

## Build Performance

### Build Time
- **Clean Build:** <60s ✅ (Current: ~9-10s)
- **Incremental Build:** <30s
- **Build Time Increase:** ≤20% vs baseline ✅

### Build Optimization
- **Webpack Bundle Analyzer:** Used for monitoring
- **Tree Shaking:** Enabled ✅
- **Code Splitting:** Automatic with Next.js App Router ✅
- **Minification:** Enabled ✅

## Loading Performance

### Critical Resources
- **Critical CSS:** Inlined (<14KB)
- **Above-the-fold images:** Preloaded
- **Fonts:** font-display: swap ✅
- **Priority Resources:** < 20 resources

### Caching Strategy
- **Static Assets:** 1 year (with cache busting)
- **HTML Pages:** 1 hour (ISR)
- **API Responses:** 5 minutes (stale-while-revalidate)

## Monitoring & Enforcement

### Development Tools
- **Lighthouse CI:** Automated audits
- **Webpack Bundle Analyzer:** Bundle analysis
- **Chrome DevTools Performance:** Runtime profiling
- **Next.js Analytics:** Core Web Vitals monitoring

### CI/CD Integration (Future)
- **Bundle Size Checks:** Fail if budgets exceeded
- **Lighthouse Thresholds:** Fail if scores below targets
- **Performance Regression Tests:** Automated testing

## Measurement Methodology

### Testing Conditions
- **Network:** 3G throttling (for mobile testing)
- **Device:** Desktop (Mid-range), Mobile (iPhone 12 equivalent)
- **Location:** North America (for consistency)
- **Cache:** Disabled (first-load scenarios)

### Tools
- **Lighthouse:** Chrome DevTools
- **WebPageTest:** Real-world testing
- **Chrome DevTools:** Network, Performance, Coverage tabs
- **Bundle Analyzer:** @next/bundle-analyzer

## Current Status (October 16, 2025)

### ✅ Within Budget
- Initial JS Bundle: 169KB (Target: <200KB)
- CSS Bundle (gzipped): ~13KB (Target: <50KB)
- Build Time: ~9-10s (Target: <60s)
- Font Optimization: font-display: swap enabled
- Image Optimization: Next.js Image component used

### ⚠️ Needs Attention
- Critical CSS Inlining: Not implemented
- Lighthouse Audits: Pending completion

### 📊 To Be Measured
- Lighthouse Performance Scores
- Core Web Vitals metrics
- Real-world performance data

## Optimization Opportunities

### High Priority
1. **Critical CSS Inlining:** Extract and inline above-the-fold styles
2. **Font Preloading:** Add preload tags for custom fonts
3. **Image Optimization:** Ensure all images use modern formats

### Medium Priority
1. **Third-party Scripts:** Audit and optimize any external dependencies
2. **Dynamic Imports:** Implement for heavy components
3. **Service Worker:** Cache critical resources

### Low Priority
1. **Resource Hints:** Add prefetch/preconnect for external domains
2. **Compression:** Verify Brotli compression in production
3. **CDN:** Implement CDN for static assets

## Budget Reviews

### Frequency
- **Monthly:** Review Core Web Vitals and bundle sizes
- **Quarterly:** Comprehensive performance audit
- **Major Changes:** Re-assess budgets after significant updates

### Stakeholders
- **Development Team:** Daily monitoring
- **Product Manager:** Monthly reviews
- **Stakeholders:** Quarterly performance reports

---

**Notes:**
- Budgets are based on industry standards and user experience research
- Adjustments may be made based on real-world usage data
- Priority given to user-perceived performance metrics