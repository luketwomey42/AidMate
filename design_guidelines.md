# Design Guidelines: EMS AI Assistant Browser Extension

## Design Approach
**Utility-Focused Medical Tool** - Following patterns from productivity extensions (Grammarly, Notion Web Clipper) with medical-grade clarity and accessibility. Prioritizing speed, legibility, and zero-error interactions for emergency medical contexts.

## Core Design Principles

**Medical-Grade Clarity**
- High contrast ratios (WCAG AAA) for readability in ambulance/field conditions
- Immediate visual hierarchy - critical information stands out instantly
- Zero ambiguity in interactive elements and AI responses
- Clear distinction between AI suggestions and confirmed actions

**Emergency-Optimized Access**
- Floating action button for instant extension activation
- Keyboard shortcuts for all primary functions
- Single-click access to each of the three main features
- Persistent quick-access toolbar when activated

## Extension Architecture

**Primary Interface: Slide-in Side Panel (400px width)**
- Anchors to right side of browser window
- Semi-transparent backdrop (backdrop-blur) when active
- Panel contains tabbed interface for three main functions
- Collapsible to icon-only mode for unobtrusive monitoring

**Secondary Interface: Inline Suggestions**
- Context-aware overlays appear near relevant form fields
- Floating tooltip-style UI for quick medication suggestions
- Non-blocking, dismissible notifications

## Typography System

**Fonts**
- Primary: Inter (Google Fonts) - exceptional readability at all sizes
- Monospace: JetBrains Mono - for medical codes, dosages, precise data

**Hierarchy**
- Feature Headers: 18px, semibold (600)
- AI Response Headers: 16px, medium (500)
- Body Content: 15px, regular (400) - larger than typical for field visibility
- Critical Info (dosages, warnings): 16px, semibold (600)
- Metadata/timestamps: 13px, regular (400)

## Layout System

**Spacing Units: 4, 8, 16, 24, 32**
- Dense information requires tighter spacing (4-8) for data fields
- Generous breathing room (16-24) between distinct functional sections
- 32px padding around panel edges for touch-friendly margins

**Component Layouts**
- Chat-style interface for Medical Advice (conversational AI)
- Document editor style for Narrative Assistant (side-by-side preview)
- Upload + results grid for OCR Documentation feature

## Component Library

### Navigation
**Tab Bar** (top of side panel)
- Three equal-width tabs with icons + labels
- Icons: Medical cross, Document, Camera
- Active state: underline indicator, no background change
- Touch target: 48px height minimum

### Medical Advice Interface
**Chat Layout**
- Reverse chronological message flow (newest at bottom)
- User queries: right-aligned, compact
- AI responses: left-aligned, expandable cards
- Medication suggestions in distinct card format with:
  - Drug name (bold, 16px)
  - Dosage (monospace, highlighted)
  - Route and frequency
  - Critical warnings (if any) in alert styling
  - "Apply to form" action button

### Narrative Assistant
**Split View**
- Left: Text input area with AI enhancement controls
- Right: Live preview of formatted narrative
- Bottom bar: Word count, suggestion controls, copy/export
- Inline AI suggestions appear as subtle annotations

### Documentation Scanner
**Upload Zone**
- Large drop zone with camera icon (200x150px minimum)
- "Take Photo" and "Upload File" buttons
- Thumbnail grid of uploaded images (2 columns)
- Each thumbnail shows extraction status and action buttons

**Extraction Results**
- Expandable cards showing detected fields
- Field name + extracted value in two-column layout
- Edit icon for corrections
- "Insert into form" checkbox for batch filling

## Interactive Elements

**Buttons**
- Primary: Solid, rounded (8px), 40px height
- Secondary: Outline only, same dimensions
- Danger/Warning: Distinct treatment for medication contraindications
- Icon buttons: 40x40px minimum for field use

**Form Inputs**
- 44px height (touch-optimized)
- 2px border, rounded (6px)
- Clear focus states with thicker border
- Inline validation with immediate feedback

**Loading States**
- Skeleton screens for AI processing
- Progress indicators for OCR extraction
- "Thinking" animation for medical queries

## Critical Medical UI Patterns

**Medication Suggestions Card**
```
[MEDICATION ICON] Medication Name
Dosage: [highlighted in monospace]
Route: IV/IM/PO • Frequency: Q4H
⚠️ Contraindications: [if any]
[Apply to PCR] [More Info]
```

**Warning/Alert System**
- Three levels: Info (blue accent), Caution (amber), Critical (red)
- Icons + text, never icon-only
- Persistent until acknowledged for critical alerts

**Confidence Indicators**
- AI suggestions show confidence level (High/Medium/Low)
- Visual indicator: subtle badge or border treatment
- Low confidence suggestions require manual confirmation

## Accessibility

**Essential Requirements**
- All interactive elements: minimum 44x44px touch targets
- Keyboard navigation: tab order follows logical task flow
- Screen reader announcements for AI-generated content
- Skip to primary action shortcuts
- No color-only information (icons + text always)

## Extension States

**Collapsed Mode**
- Floating icon (56x56px) in bottom-right corner
- Badge notification for pending AI suggestions
- Click to expand full panel

**Active Mode**
- Full side panel (400px)
- Backdrop blur on main page content
- ESC key to collapse

**Inline Mode**
- Minimal overlays near form fields
- Auto-positioning to avoid obscuring critical content

## Images
No hero images or marketing imagery. This is a functional medical tool.

**Icons Required**
- Use Heroicons (CDN) for all UI icons
- Medical-specific icons from Font Awesome medical set
- Consistent 24px sizing for tab/feature icons
- 16px for inline action icons

**User-Generated Content**
- Documentation photos displayed as thumbnails (100x75px)
- Expandable to full view in modal
- Maintain aspect ratios, no cropping of medical documentation

---

**Performance Note**: Extension must load instantly. Minimize animations - only use purposeful loading states and subtle transitions (200ms max) for panel slide-in/out.