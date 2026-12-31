// AuditManage — Data definitions, industry templates, plans, tax tables, and realistic sample datasets

window.AIAuditData = (() => {
  const CATEGORIES = {
    revenue: { id: 'revenue', label: 'Revenue / Income', color: '#059669', group: 'income', deductible: false, icon: '↗' },
    payroll: { id: 'payroll', label: 'Payroll & Wages', color: '#2563EB', group: 'payroll', deductible: true, icon: '👥' },
    rent: { id: 'rent', label: 'Rent & Lease', color: '#475569', group: 'expense', deductible: true, icon: '🏢' },
    inventory: { id: 'inventory', label: 'Inventory & COGS', color: '#0D9488', group: 'expense', deductible: true, icon: '📦' },
    grocery: { id: 'grocery', label: 'Grocery & Food', color: '#16A34A', group: 'expense', deductible: false, icon: '🛒' },
    entertainment: { id: 'entertainment', label: 'Entertainment & Dining', color: '#DB2777', group: 'expense', deductible: false, icon: '🎬' },
    travel: { id: 'travel', label: 'Travel & Lodging', color: '#7C3AED', group: 'expense', deductible: true, icon: '✈️' },
    shopping: { id: 'shopping', label: 'Shopping & Retail', color: '#EA580C', group: 'expense', deductible: false, icon: '🛍️' },
    office_supplies: { id: 'office_supplies', label: 'Office Supplies', color: '#0891B2', group: 'expense', deductible: true, icon: '📎' },
    fuel_gas: { id: 'fuel_gas', label: 'Gas & Fuel', color: '#D97706', group: 'expense', deductible: true, icon: '⛽' },
    utilities: { id: 'utilities', label: 'Utilities & Internet', color: '#64748B', group: 'expense', deductible: true, icon: '💡' },
    software: { id: 'software', label: 'Software & Subscriptions', color: '#4F46E5', group: 'expense', deductible: true, icon: '💻' },
    marketing: { id: 'marketing', label: 'Marketing & Ads', color: '#E11D48', group: 'expense', deductible: true, icon: '📣' },
    insurance: { id: 'insurance', label: 'Insurance', color: '#0F766E', group: 'expense', deductible: true, icon: '🛡️' },
    maintenance: { id: 'maintenance', label: 'Repairs & Maintenance', color: '#B45309', group: 'expense', deductible: true, icon: '🔧' },
    professional_services: { id: 'professional_services', label: 'Legal & Accounting', color: '#334155', group: 'expense', deductible: true, icon: '⚖️' },
    taxes: { id: 'taxes', label: 'Taxes & Fees', color: '#DC2626', group: 'tax', deductible: false, icon: '🏛️' },
    loan_debt: { id: 'loan_debt', label: 'Loans & Debt Payments', color: '#9333EA', group: 'expense', deductible: false, icon: '🏦' },
    misc: { id: 'misc', label: 'Miscellaneous', color: '#94A3B8', group: 'expense', deductible: false, icon: '•' }
  };

  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const PLANS = [
    {
      id: 'starter',
      name: 'Starter',
      tagline: 'For individuals & solo operators getting total clarity over every dollar.',
      priceMonthly: 20,
      trialDays: 14,
      maxUsers: 1,
      userLabel: '1 User',
      popular: false,
      cta: 'Start 14-Day Free Trial',
      features: [
        '1 user login (Personal or Solo account)',
        'Monthly & yearly bank statement audits (CSV/PDF)',
        'Automatic spending spreadsheets (Grocery, Travel, Entertainment, Shopping, Office & more)',
        'Gas & mileage tracker with tax deduction estimates',
        'Subscription & duplicate charge detection',
        'AI Bo personal finance assistant',
        'Exportable CSV & printable PDF audit reports'
      ],
      access: 'Single Owner login only'
    },
    {
      id: 'growth',
      name: 'Business Growth',
      tagline: 'Built for growing businesses that need payroll, staffing, and cost control.',
      priceMonthly: 50,
      trialDays: 14,
      maxUsers: 5,
      userLabel: 'Up to 5 Users',
      popular: true,
      cta: 'Start 14-Day Free Trial',
      features: [
        'Up to 5 team members with role-based permissions',
        'Everything in Starter, plus business-field templates',
        'Payroll cost calculator & % of revenue benchmarks',
        'Crucial Positions Checklist & missing-hire AI alerts',
        'Smart Employee Scheduler (burnout & overstaffing prevention)',
        'Cash flow, runway, break-even & tax readiness dashboard',
        'AI Bo system-crack diagnostics & action plans'
      ],
      access: 'Owner, Finance Manager, Ops Manager, Bookkeeper & Staff roles'
    },
    {
      id: 'enterprise',
      name: 'Enterprise',
      tagline: 'Full finance-manager intelligence across multi-location teams & CPAs.',
      priceMonthly: 130,
      trialDays: 14,
      maxUsers: 25,
      userLabel: 'Up to 25 Users',
      popular: false,
      cta: 'Start 14-Day Free Trial',
      features: [
        'Up to 25 users (expandable seats & external CPA links)',
        'Everything in Growth across multiple entities/locations',
        'Granular department-level spending & payroll audits',
        'Advanced peak-demand vs. labor-cost AI optimization',
        'Vendor contract & negotiation savings tracker',
        'Priority AI Bo deep-audit diagnostics & custom KPIs',
        'Audit-ready CPA packet exports & activity logs'
      ],
      access: 'Multi-entity Admin, Department Leads, External CPA & View-only seats'
    }
  ];

  const ROLE_DEFINITIONS = [
    { id: 'owner', label: 'Owner / Admin', desc: 'Full access to audits, billing, team seats, and all exports.', perms: { audits: true, spreadsheets: true, payroll: true, scheduler: true, billing: true, export: true } },
    { id: 'finance', label: 'Finance Manager', desc: 'Audits statements, manages budgets, tax prep, and cost cuts.', perms: { audits: true, spreadsheets: true, payroll: true, scheduler: false, billing: false, export: true } },
    { id: 'ops', label: 'Operations Manager', desc: 'Manages roles checklist, employee schedules, and mileage logs.', perms: { audits: false, spreadsheets: false, payroll: true, scheduler: true, billing: false, export: true } },
    { id: 'bookkeeper', label: 'Bookkeeper / CPA', desc: 'Read/export access to spreadsheets, deductions, and audit reports.', perms: { audits: true, spreadsheets: true, payroll: true, scheduler: false, billing: false, export: true } },
    { id: 'staff', label: 'Staff / Viewer', desc: 'Views assigned schedule and logs mileage/fuel receipts only.', perms: { audits: false, spreadsheets: false, payroll: false, scheduler: true, billing: false, export: false } }
  ];

  const INDUSTRIES = {
    restaurant: {
      id: 'restaurant',
      name: 'Restaurant & Hospitality',
      icon: '🍽️',
      mode: 'business',
      payrollBenchmark: [25, 34],
      targetMargin: 12,
      demandCurve: [10, 15, 25, 35, 55, 85, 92, 60, 35, 40, 72, 98, 95, 78, 45, 20], // 7am-10pm
      positions: [
        { id: 'gm', title: 'General Manager', dept: 'Leadership', priority: 'Critical', estMonthlyPay: 5200, filled: true, whyNeeded: 'Owns daily P&L, vendor ordering, and shift accountability.', systemCrack: 'Owner gets pulled into every floor fire and loses strategic oversight.' },
        { id: 'chef', title: 'Head Chef / Kitchen Lead', dept: 'Kitchen', priority: 'Critical', estMonthlyPay: 4800, filled: true, whyNeeded: 'Controls food cost, waste, prep quality, and ticket times.', systemCrack: 'Food waste and inconsistent plates silently erode 4-7% of gross revenue.' },
        { id: 'sous', title: 'Sous Chef / Prep Lead', dept: 'Kitchen', priority: 'High', estMonthlyPay: 3600, filled: false, whyNeeded: 'Prevents head chef burnout and covers high-volume prep & weekends.', systemCrack: 'Single-point-of-failure in kitchen; overtime spikes every busy weekend.' },
        { id: 'line_cooks', title: 'Line Cooks (2–4)', dept: 'Kitchen', priority: 'Critical', estMonthlyPay: 3100, filled: true, whyNeeded: 'Sustains fast ticket times during peak lunch and dinner rushes.', systemCrack: 'Slow kitchen turns cause lower table turnover and refunds.' },
        { id: 'servers', title: 'Servers / FOH Team', dept: 'Front of House', priority: 'Critical', estMonthlyPay: 2400, filled: true, whyNeeded: 'Drives upsells, guest satisfaction, and repeat business.', systemCrack: 'Understaffed sections lower check averages and tip retention.' },
        { id: 'shift_lead', title: 'Shift Supervisor / Host Lead', dept: 'Front of House', priority: 'High', estMonthlyPay: 2900, filled: false, whyNeeded: 'Balances seating flow and releases overstaffed shifts on slow afternoons.', systemCrack: 'Staff stay clocked in during dead hours, wasting $600–$1,400/mo in labor.' },
        { id: 'dish', title: 'Dishwasher / Utility', dept: 'Kitchen', priority: 'High', estMonthlyPay: 2300, filled: true, whyNeeded: 'Keeps line cooks cooking instead of washing pans during rushes.', systemCrack: 'Higher-paid cooks end up doing low-leverage dishwashing tasks.' },
        { id: 'bookkeeper', title: 'Bookkeeper / Inventory Controller', dept: 'Finance', priority: 'Critical', estMonthlyPay: 1400, filled: false, whyNeeded: 'Weekly food-cost tracking, invoice checks, and sales tax reconciliation.', systemCrack: 'Vendor price hikes and double-billed invoices go unnoticed for months.' },
        { id: 'marketing', title: 'Local Marketing & Social Lead (PT)', dept: 'Growth', priority: 'Recommended', estMonthlyPay: 900, filled: true, whyNeeded: 'Fills slow Tue/Wed nights via local promos and review replies.', systemCrack: 'Relies only on walk-ins with unpredictable mid-week cash flow.' }
      ],
      employees: [
        { id: 'e1', name: 'Marcus Rivera', role: 'General Manager', hourlyRate: 30, targetHours: 40, type: 'Salaried/FT' },
        { id: 'e2', name: 'Elena Chen', role: 'Head Chef', hourlyRate: 28, targetHours: 40, type: 'FT' },
        { id: 'e3', name: 'Jordan Brooks', role: 'Line Cook', hourlyRate: 20, targetHours: 36, type: 'FT' },
        { id: 'e4', name: 'Talia Patel', role: 'Line Cook', hourlyRate: 19, targetHours: 32, type: 'PT' },
        { id: 'e5', name: 'Devon Hayes', role: 'Server', hourlyRate: 16, targetHours: 30, type: 'PT' },
        { id: 'e6', name: 'Maya Lopez', role: 'Server', hourlyRate: 16, targetHours: 28, type: 'PT' },
        { id: 'e7', name: 'Chris Okafor', role: 'Dishwasher', hourlyRate: 15, targetHours: 26, type: 'PT' }
      ]
    },
    retail: {
      id: 'retail',
      name: 'Retail & E-Commerce',
      icon: '🛍️',
      mode: 'business',
      payrollBenchmark: [16, 24],
      targetMargin: 18,
      demandCurve: [5, 10, 22, 40, 62, 74, 80, 76, 68, 75, 88, 70, 50, 30, 15, 5],
      positions: [
        { id: 'store_mgr', title: 'Store / Ops Manager', dept: 'Leadership', priority: 'Critical', estMonthlyPay: 4700, filled: true, whyNeeded: 'Oversees floor standards, KPIs, and daily bank reconciliations.', systemCrack: 'Inconsistent cash handling and lost shrink tracking.' },
        { id: 'buyer', title: 'Inventory & Purchasing Specialist', dept: 'Operations', priority: 'Critical', estMonthlyPay: 3800, filled: false, whyNeeded: 'Prevents dead stock and avoids out-of-stock bestsellers.', systemCrack: 'Cash gets trapped on slow-moving shelves while top SKUs sell out.' },
        { id: 'sales_assoc', title: 'Sales Associates (2–3)', dept: 'Sales', priority: 'Critical', estMonthlyPay: 2600, filled: true, whyNeeded: 'Converts foot traffic and delivers strong customer service.', systemCrack: 'High walkout rates and lower basket size.' },
        { id: 'fulfillment', title: 'Fulfillment & Receiving Clerk', dept: 'Logistics', priority: 'High', estMonthlyPay: 2700, filled: true, whyNeeded: 'Handles online orders, returns, and accurate stock counts.', systemCrack: 'Shipping errors increase refund and chargeback expenses.' },
        { id: 'ecom', title: 'E-Commerce / Ads Specialist (PT)', dept: 'Growth', priority: 'High', estMonthlyPay: 2100, filled: false, whyNeeded: 'Monitors ROAS, email flows, and abandoned cart recovery.', systemCrack: 'Ad spend leaks on unprofitable campaigns.' },
        { id: 'bookkeeper', title: 'Bookkeeper / Sales Tax Lead', dept: 'Finance', priority: 'Critical', estMonthlyPay: 1200, filled: false, whyNeeded: 'Tracks COGS, merchant fees, and multi-state sales tax filings.', systemCrack: 'Merchant fee creep and surprise quarterly tax penalties.' },
        { id: 'cx', title: 'Customer Support Rep (PT)', dept: 'Support', priority: 'Recommended', estMonthlyPay: 1500, filled: true, whyNeeded: 'Resolves return requests quickly to protect reviews.', systemCrack: 'Delayed replies trigger disputes and negative reviews.' }
      ],
      employees: [
        { id: 'e1', name: 'Hannah Kim', role: 'Store Manager', hourlyRate: 27, targetHours: 40, type: 'FT' },
        { id: 'e2', name: 'Noah Morales', role: 'Sales Associate', hourlyRate: 17, targetHours: 32, type: 'PT' },
        { id: 'e3', name: 'Priya Singh', role: 'Sales Associate', hourlyRate: 17, targetHours: 30, type: 'PT' },
        { id: 'e4', name: 'Samir Haddad', role: 'Fulfillment Clerk', hourlyRate: 18, targetHours: 36, type: 'FT' },
        { id: 'e5', name: 'Ashley Ward', role: 'Support Rep', hourlyRate: 17, targetHours: 24, type: 'PT' }
      ]
    },
    construction: {
      id: 'construction',
      name: 'Construction & Trades',
      icon: '🏗️',
      mode: 'business',
      payrollBenchmark: [28, 38],
      targetMargin: 16,
      demandCurve: [75, 92, 95, 95, 90, 80, 65, 85, 88, 70, 35, 15, 5, 0, 0, 0],
      positions: [
        { id: 'foreman', title: 'Site Foreman / Project Lead', dept: 'Field', priority: 'Critical', estMonthlyPay: 5800, filled: true, whyNeeded: 'Keeps crews productive, safe, and on schedule across active jobs.', systemCrack: 'Idle crew hours and costly rework drain job profitability.' },
        { id: 'estimator', title: 'Estimator & Bid Manager', dept: 'Sales', priority: 'Critical', estMonthlyPay: 5000, filled: false, whyNeeded: 'Prices material escalation, labor burden, and change orders accurately.', systemCrack: 'Underbid jobs erase months of profit before work even finishes.' },
        { id: 'skilled', title: 'Licensed Trades / Lead Techs', dept: 'Field', priority: 'Critical', estMonthlyPay: 4900, filled: true, whyNeeded: 'Delivers code-compliant core work and mentors apprentices.', systemCrack: 'Permits fail inspection and require expensive return visits.' },
        { id: 'apprentice', title: 'Helpers / Apprentices', dept: 'Field', priority: 'High', estMonthlyPay: 2900, filled: true, whyNeeded: 'Handles prep, cleanup, and material hauling so skilled techs bill out.', systemCrack: 'Paying $45/hr tradespeople to haul lumber kills margins.' },
        { id: 'coord', title: 'Office / Dispatch Coordinator', dept: 'Operations', priority: 'High', estMonthlyPay: 3400, filled: false, whyNeeded: 'Schedules permits, inspections, supplier drops, and client updates.', systemCrack: 'Missed calls and double-booked crews waste fuel and billable hours.' },
        { id: 'ar_bookkeeper', title: 'Job-Costing Bookkeeper', dept: 'Finance', priority: 'Critical', estMonthlyPay: 1800, filled: false, whyNeeded: 'Tracks AR draws, lien waivers, fuel logs, and true profit per job.', systemCrack: 'Overdue client invoices create cash flow crunches mid-project.' },
        { id: 'safety', title: 'Safety & Fleet Lead (PT)', dept: 'Compliance', priority: 'Recommended', estMonthlyPay: 1400, filled: true, whyNeeded: 'Maintains vehicles, OSHA compliance, and lowers insurance mods.', systemCrack: 'Unplanned truck breakdowns and high workers-comp premiums.' }
      ],
      employees: [
        { id: 'e1', name: 'Carlos Vega', role: 'Site Foreman', hourlyRate: 34, targetHours: 40, type: 'FT' },
        { id: 'e2', name: 'Derek Stone', role: 'Lead Tech', hourlyRate: 31, targetHours: 40, type: 'FT' },
        { id: 'e3', name: 'Trevor Hall', role: 'Lead Tech', hourlyRate: 29, targetHours: 40, type: 'FT' },
        { id: 'e4', name: 'Benny Ortiz', role: 'Apprentice', hourlyRate: 20, targetHours: 36, type: 'FT' },
        { id: 'e5', name: 'Lucas Grant', role: 'Apprentice', hourlyRate: 19, targetHours: 32, type: 'PT' }
      ]
    },
    healthcare: {
      id: 'healthcare',
      name: 'Healthcare & Dental Clinic',
      icon: '🩺',
      mode: 'business',
      payrollBenchmark: [30, 42],
      targetMargin: 20,
      demandCurve: [30, 75, 92, 95, 88, 60, 55, 82, 90, 78, 45, 15, 0, 0, 0, 0],
      positions: [
        { id: 'practice_mgr', title: 'Practice Manager', dept: 'Leadership', priority: 'Critical', estMonthlyPay: 5500, filled: true, whyNeeded: 'Oversees patient flow, provider schedules, and KPI reporting.', systemCrack: 'Providers handle admin tasks instead of billable patient care.' },
        { id: 'billing', title: 'Medical Billing & Coding Specialist', dept: 'Finance', priority: 'Critical', estMonthlyPay: 4200, filled: false, whyNeeded: 'Prevents denied claims and accelerates insurance reimbursements.', systemCrack: 'Unworked claim denials silently write off 5–11% of revenue.' },
        { id: 'front_desk', title: 'Patient Intake / Front Desk (2)', dept: 'Admin', priority: 'Critical', estMonthlyPay: 3000, filled: true, whyNeeded: 'Confirms appointments, verifies insurance, and cuts no-shows.', systemCrack: 'Empty chair gaps cost hundreds of dollars per hour.' },
        { id: 'clinical_asst', title: 'Medical / Dental Assistants', dept: 'Clinical', priority: 'Critical', estMonthlyPay: 3300, filled: true, whyNeeded: 'Turns rooms rapidly and preps charts ahead of providers.', systemCrack: 'Bottlenecks reduce daily patient capacity.' },
        { id: 'compliance', title: 'HIPAA & Sterilization Coordinator (PT)', dept: 'Compliance', priority: 'High', estMonthlyPay: 1400, filled: false, whyNeeded: 'Maintains audit readiness, logs, and supply expiration dates.', systemCrack: 'Regulatory risk and wasted expired medical supplies.' },
        { id: 'recall', title: 'Patient Recall & Follow-Up Rep (PT)', dept: 'Growth', priority: 'Recommended', estMonthlyPay: 1900, filled: true, whyNeeded: 'Re-books overdue cleanings/visits for recurring revenue.', systemCrack: 'Patient lifetime value drops significantly.' }
      ],
      employees: [
        { id: 'e1', name: 'Dr. Nina Shah', role: 'Lead Provider', hourlyRate: 72, targetHours: 36, type: 'FT' },
        { id: 'e2', name: 'Rachel Moss', role: 'Practice Manager', hourlyRate: 32, targetHours: 40, type: 'FT' },
        { id: 'e3', name: 'Kevin Park', role: 'Clinical Assistant', hourlyRate: 22, targetHours: 38, type: 'FT' },
        { id: 'e4', name: 'Sofia Cruz', role: 'Front Desk', hourlyRate: 20, targetHours: 36, type: 'FT' },
        { id: 'e5', name: 'Amber Cole', role: 'Recall Rep', hourlyRate: 19, targetHours: 24, type: 'PT' }
      ]
    },
    agency: {
      id: 'agency',
      name: 'Professional Services & Agency',
      icon: '💼',
      mode: 'business',
      payrollBenchmark: [38, 50],
      targetMargin: 24,
      demandCurve: [10, 45, 85, 95, 95, 78, 82, 92, 85, 60, 25, 10, 0, 0, 0, 0],
      positions: [
        { id: 'account_mgr', title: 'Account Manager / Client Success', dept: 'Client', priority: 'Critical', estMonthlyPay: 5200, filled: true, whyNeeded: 'Protects renewals, expands retainers, and manages expectations.', systemCrack: 'Scope creep and churn erode recurring monthly revenue.' },
        { id: 'pm', title: 'Project / Delivery Manager', dept: 'Operations', priority: 'Critical', estMonthlyPay: 4800, filled: false, whyNeeded: 'Keeps utilization high and projects profitable on deadline.', systemCrack: 'Senior talent spends 30% of their week on status chaos.' },
        { id: 'specialists', title: 'Core Delivery Specialists', dept: 'Delivery', priority: 'Critical', estMonthlyPay: 5400, filled: true, whyNeeded: 'Produces client work at high quality and healthy margins.', systemCrack: 'Delayed launches damage reputation and referrals.' },
        { id: 'sales', title: 'Business Development / Sales Lead', dept: 'Growth', priority: 'High', estMonthlyPay: 4500, filled: false, whyNeeded: 'Maintains a steady pipeline so revenue doesn\'t roller-coaster.', systemCrack: 'Feast-or-famine quarters force emergency discounting.' },
        { id: 'controller', title: 'Fractional Controller / Bookkeeper', dept: 'Finance', priority: 'Critical', estMonthlyPay: 1600, filled: false, whyNeeded: 'Monitors billable utilization, SaaS bloat, and AR aging.', systemCrack: 'Software subscriptions stack up and clients pay 45+ days late.' },
        { id: 'ops_asst', title: 'Executive / Ops Assistant (PT)', dept: 'Admin', priority: 'Recommended', estMonthlyPay: 1800, filled: true, whyNeeded: 'Clears scheduling, invoicing follow-ups, and vendor renewals.', systemCrack: 'Leadership loses billable hours to routine admin.' }
      ],
      employees: [
        { id: 'e1', name: 'Owen Bennett', role: 'Account Manager', hourlyRate: 34, targetHours: 40, type: 'FT' },
        { id: 'e2', name: 'Maya Lin', role: 'Senior Specialist', hourlyRate: 42, targetHours: 38, type: 'FT' },
        { id: 'e3', name: 'Eliot Vance', role: 'Specialist', hourlyRate: 34, targetHours: 40, type: 'FT' },
        { id: 'e4', name: 'Chloe Diaz', role: 'Ops Assistant', hourlyRate: 24, targetHours: 25, type: 'PT' }
      ]
    },
    logistics: {
      id: 'logistics',
      name: 'Trucking, Delivery & Logistics',
      icon: '🚚',
      mode: 'business',
      payrollBenchmark: [24, 34],
      targetMargin: 15,
      demandCurve: [65, 85, 92, 90, 82, 75, 80, 88, 92, 76, 55, 40, 28, 15, 10, 10],
      positions: [
        { id: 'dispatch', title: 'Lead Dispatcher / Route Planner', dept: 'Operations', priority: 'Critical', estMonthlyPay: 4500, filled: true, whyNeeded: 'Optimizes routes to minimize deadhead miles and fuel spend.', systemCrack: 'Empty return miles quietly burn $1,200+ in excess fuel monthly.' },
        { id: 'drivers', title: 'Drivers / Fleet Operators', dept: 'Fleet', priority: 'Critical', estMonthlyPay: 4200, filled: true, whyNeeded: 'Delivers on time with strong safety and fuel-efficiency habits.', systemCrack: 'Late deliveries incur SLA fees and lost contracts.' },
        { id: 'fleet_maint', title: 'Fleet Maintenance Coordinator', dept: 'Maintenance', priority: 'High', estMonthlyPay: 3600, filled: false, whyNeeded: 'Schedules preventive oil/tire work before roadside breakdowns.', systemCrack: 'Emergency towing and downtime cost 3–4× preventive maintenance.' },
        { id: 'safety', title: 'DOT / Safety Compliance Specialist', dept: 'Compliance', priority: 'Critical', estMonthlyPay: 1900, filled: false, whyNeeded: 'Audits ELD logs, IFTA fuel taxes, and driver qualification files.', systemCrack: 'Fines, failed audits, and soaring commercial insurance rates.' },
        { id: 'billing', title: 'Freight Billing / Factoring Coord.', dept: 'Finance', priority: 'High', estMonthlyPay: 2600, filled: false, whyNeeded: 'Submits BOLs same-day and audits fuel card rebates.', systemCrack: 'Delayed invoicing forces high-interest factoring fees.' }
      ],
      employees: [
        { id: 'e1', name: 'Derrick Cole', role: 'Dispatcher', hourlyRate: 26, targetHours: 40, type: 'FT' },
        { id: 'e2', name: 'Raymundo Silva', role: 'Driver', hourlyRate: 25, targetHours: 40, type: 'FT' },
        { id: 'e3', name: 'Andre Freeman', role: 'Driver', hourlyRate: 24, targetHours: 38, type: 'FT' },
        { id: 'e4', name: 'Tina Morales', role: 'Driver', hourlyRate: 24, targetHours: 36, type: 'PT' }
      ]
    },
    salon: {
      id: 'salon',
      name: 'Salon, Spa & Wellness',
      icon: '💆',
      mode: 'business',
      payrollBenchmark: [35, 48],
      targetMargin: 16,
      demandCurve: [5, 25, 60, 78, 88, 92, 85, 80, 90, 92, 75, 40, 12, 0, 0, 0],
      positions: [
        { id: 'manager', title: 'Salon / Spa Manager', dept: 'Leadership', priority: 'Critical', estMonthlyPay: 4200, filled: true, whyNeeded: 'Coaches retail add-ons, rebooking rates, and balanced schedules.', systemCrack: 'Stylist burnout leads to turnover and clients leaving with them.' },
        { id: 'reception', title: 'Front Desk / Booking Coordinator', dept: 'Admin', priority: 'Critical', estMonthlyPay: 2500, filled: true, whyNeeded: 'Fills last-minute cancellations and checks guests out smoothly.', systemCrack: 'Missed calls equal lost appointments during busy stretches.' },
        { id: 'providers', title: 'Licensed Stylists / Therapists', dept: 'Service', priority: 'Critical', estMonthlyPay: 3800, filled: true, whyNeeded: 'Core revenue generators and client loyalty drivers.', systemCrack: 'Waitlists push repeat clients to competitors.' },
        { id: 'inventory', title: 'Backbar & Retail Inventory Lead (PT)', dept: 'Operations', priority: 'High', estMonthlyPay: 1000, filled: false, whyNeeded: 'Prevents product over-pouring and stockouts on high-margin retail.', systemCrack: 'Color/supply waste silently cuts 3–5% off service margins.' },
        { id: 'bookkeeper', title: 'Bookkeeper / Payroll & Tips Lead', dept: 'Finance', priority: 'Critical', estMonthlyPay: 1100, filled: false, whyNeeded: 'Accurate commission tiers, tip reporting, and tax set-asides.', systemCrack: 'Payroll commission disputes hurt morale and risk IRS issues.' }
      ],
      employees: [
        { id: 'e1', name: 'Camille Laurent', role: 'Salon Manager', hourlyRate: 26, targetHours: 38, type: 'FT' },
        { id: 'e2', name: 'Jade Nguyen', role: 'Senior Stylist', hourlyRate: 28, targetHours: 34, type: 'FT' },
        { id: 'e3', name: 'Brianna Scott', role: 'Stylist', hourlyRate: 24, targetHours: 32, type: 'FT' },
        { id: 'e4', name: 'Zoe Ramirez', role: 'Front Desk', hourlyRate: 17, targetHours: 28, type: 'PT' }
      ]
    },
    realestate: {
      id: 'realestate',
      name: 'Real Estate & Property Mgmt',
      icon: '🏠',
      mode: 'business',
      payrollBenchmark: [18, 28],
      targetMargin: 28,
      demandCurve: [10, 40, 75, 88, 90, 70, 75, 85, 82, 65, 30, 15, 0, 0, 0, 0],
      positions: [
        { id: 'prop_mgr', title: 'Property Manager', dept: 'Operations', priority: 'Critical', estMonthlyPay: 4800, filled: true, whyNeeded: 'Handles renewals, inspections, and vendor SLA control.', systemCrack: 'Vacancy days and deferred repairs destroy NOI.' },
        { id: 'leasing', title: 'Leasing / Showing Specialist', dept: 'Sales', priority: 'High', estMonthlyPay: 3300, filled: false, whyNeeded: 'Turns leads fast to reduce vacant unit carrying costs.', systemCrack: 'Each extra vacant week costs $350–$900 per unit.' },
        { id: 'maint', title: 'Maintenance Coordinator / Tech', dept: 'Field', priority: 'Critical', estMonthlyPay: 3900, filled: true, whyNeeded: 'Batch-fixes repairs in-house instead of pricey emergency vendors.', systemCrack: 'Third-party markup adds 35–50% to routine work orders.' },
        { id: 'trust_acct', title: 'Trust Accounting Bookkeeper', dept: 'Finance', priority: 'Critical', estMonthlyPay: 1900, filled: false, whyNeeded: 'Reconciles escrow deposits, owner draws, and 1099 vendors.', systemCrack: 'Escrow errors trigger severe licensing & audit risk.' },
        { id: 'tc', title: 'Transaction Coordinator (PT)', dept: 'Admin', priority: 'Recommended', estMonthlyPay: 1600, filled: true, whyNeeded: 'Keeps closings, disclosures, and deadlines airtight.', systemCrack: 'Missed contingencies delay or cancel closings.' }
      ],
      employees: [
        { id: 'e1', name: 'Lauren Price', role: 'Property Manager', hourlyRate: 30, targetHours: 40, type: 'FT' },
        { id: 'e2', name: 'Gavin Brooks', role: 'Maintenance Tech', hourlyRate: 25, targetHours: 38, type: 'FT' },
        { id: 'e3', name: 'Nadia Ali', role: 'Transaction Coord.', hourlyRate: 22, targetHours: 24, type: 'PT' }
      ]
    },
    tech: {
      id: 'tech',
      name: 'Tech / SaaS Startup',
      icon: '🚀',
      mode: 'business',
      payrollBenchmark: [45, 62],
      targetMargin: 22,
      demandCurve: [5, 25, 68, 92, 96, 85, 80, 94, 90, 72, 42, 20, 10, 0, 0, 0],
      positions: [
        { id: 'eng_lead', title: 'Engineering / Tech Lead', dept: 'Product', priority: 'Critical', estMonthlyPay: 8800, filled: true, whyNeeded: 'Protects uptime, architecture, and velocity across releases.', systemCrack: 'Tech debt multiplies bug costs and delays roadmap.' },
        { id: 'product', title: 'Product / Design Lead', dept: 'Product', priority: 'High', estMonthlyPay: 6500, filled: false, whyNeeded: 'Prevents building low-ROI features users don\'t adopt.', systemCrack: 'Expensive engineering hours go into churned experiments.' },
        { id: 'cs', title: 'Customer Success & Onboarding', dept: 'Support', priority: 'Critical', estMonthlyPay: 4800, filled: true, whyNeeded: 'Drives activation and slashes monthly logo churn.', systemCrack: 'Poor onboarding kills retention before trial conversion.' },
        { id: 'revops', title: 'RevOps / Finance Controller (PT)', dept: 'Finance', priority: 'Critical', estMonthlyPay: 2600, filled: false, whyNeeded: 'Tracks burn rate, runway, cloud spend, and SaaS sprawl.', systemCrack: 'Cloud bills and idle dev tools quietly cut 3 months off runway.' },
        { id: 'growth', title: 'Growth Marketing Lead', dept: 'Growth', priority: 'High', estMonthlyPay: 5500, filled: true, whyNeeded: 'Balances CAC vs. LTV across scalable acquisition channels.', systemCrack: 'High CAC burns cash faster than recurring revenue compounds.' }
      ],
      employees: [
        { id: 'e1', name: 'Daniel Cho', role: 'Engineering Lead', hourlyRate: 58, targetHours: 40, type: 'FT' },
        { id: 'e2', name: 'Priyanka Rao', role: 'Full-Stack Dev', hourlyRate: 50, targetHours: 40, type: 'FT' },
        { id: 'e3', name: 'Jake Miller', role: 'Customer Success', hourlyRate: 30, targetHours: 38, type: 'FT' },
        { id: 'e4', name: 'Tessa Green', role: 'Growth Lead', hourlyRate: 36, targetHours: 36, type: 'FT' }
      ]
    },
    personal: {
      id: 'personal',
      name: 'Individual / Personal Finance',
      icon: '👤',
      mode: 'personal',
      payrollBenchmark: [0, 0],
      targetMargin: 20,
      demandCurve: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      positions: [
        { id: 'budget', title: 'Emergency Fund (3–6 Mo Expenses)', dept: 'Safety Net', priority: 'Critical', estMonthlyPay: 0, filled: false, whyNeeded: 'Protects you from job loss, car repairs, or surprise bills without credit card debt.', systemCrack: 'One $1,500 surprise bill forces high-interest debt cycles.' },
        { id: 'autopay', title: 'Automated Bill & Savings Transfers', dept: 'Systems', priority: 'Critical', estMonthlyPay: 0, filled: true, whyNeeded: 'Eliminates late fees and ensures you pay yourself first every payday.', systemCrack: 'Late fees and missed savings goals silently compound against you.' },
        { id: 'sub_audit', title: 'Quarterly Subscription Cleanup', dept: 'Spending', priority: 'High', estMonthlyPay: 0, filled: false, whyNeeded: 'Catches forgotten streaming, app, and gym drafts before they drain hundreds yearly.', systemCrack: 'Average household loses $45–$120/mo to unused recurring charges.' },
        { id: 'tax_folder', title: 'Tax Deduction & Mileage Folder', dept: 'Taxes', priority: 'High', estMonthlyPay: 0, filled: true, whyNeeded: 'Captures side-hustle, charity, and mileage write-offs all year.', systemCrack: 'Scrambling in April misses legitimate deductions.' },
        { id: 'insurance', title: 'Annual Insurance Rate Check', dept: 'Protection', priority: 'Recommended', estMonthlyPay: 0, filled: false, whyNeeded: 'Re-shopping auto/renters insurance every 12 months often saves $300–$700/yr.', systemCrack: 'Loyalty penalties quietly inflate premiums each renewal.' }
      ],
      employees: []
    }
  };

  function seedRand(seed) {
    let x = seed % 2147483647;
    if (x <= 0) x += 2147483646;
    return () => {
      x = (x * 16807) % 2147483647;
      return (x - 1) / 2147483646;
    };
  }

  function pad(n) { return String(n).padStart(2, '0'); }

  function generateSampleTransactions(industryId) {
    const industry = INDUSTRIES[industryId] || INDUSTRIES.restaurant;
    const rand = seedRand(industryId.split('').reduce((a, c) => a + c.charCodeAt(0) * 17, 101));
    const tx = [];
    let id = 1;
    const year = 2026;

    if (industry.mode === 'personal') {
      for (let m = 0; m < 12; m++) {
        const mm = pad(m + 1);
        const mk = (day, merchant, amount, category, account, notes = '') => {
          tx.push({
            id: `tx_${id++}`,
            date: `${year}-${mm}-${pad(Math.min(28, day))}`,
            merchant,
            amount: Number(amount.toFixed(2)),
            category,
            account,
            deductible: !!CATEGORIES[category]?.deductible && notes.toLowerCase().includes('work'),
            notes
          });
        };
        mk(1, 'Employer Direct Deposit', 3150, 'revenue', 'Checking ••4821', 'Bi-weekly paycheck');
        mk(15, 'Employer Direct Deposit', 3150, 'revenue', 'Checking ••4821', 'Bi-weekly paycheck');
        if (m === 2 || m === 6 || m === 10) mk(22, 'Freelance Design Deposit', 680 + rand() * 320, 'revenue', 'Checking ••4821', 'Side income');

        mk(2, 'Oakwood Apartments Rent', -1680, 'rent', 'Checking ••4821', 'Monthly rent');
        mk(4, 'Whole Foods Market', -(168 + rand() * 48), 'grocery', 'Rewards Card ••9104', 'Weekly groceries');
        mk(11, 'Trader Joe\'s', -(115 + rand() * 38), 'grocery', 'Rewards Card ••9104', 'Weekly groceries');
        mk(18, 'Costco Wholesale', -(195 + rand() * 55), 'grocery', 'Rewards Card ••9104', 'Bulk pantry & household');
        mk(25, 'Local Fresh Market', -(98 + rand() * 32), 'grocery', 'Rewards Card ••9104', 'Groceries');

        mk(5, 'Shell Gas Station', -(54 + rand() * 14), 'fuel_gas', 'Rewards Card ••9104', 'Fuel fill-up');
        mk(19, 'Chevron Fuel', -(51 + rand() * 16), 'fuel_gas', 'Rewards Card ••9104', 'Fuel fill-up');

        mk(6, 'Netflix Streaming', -22.99, 'software', 'Rewards Card ••9104', 'Recurring subscription');
        mk(7, 'Spotify Duo', -16.99, 'software', 'Rewards Card ••9104', 'Recurring subscription');
        mk(9, 'Peak Fitness Gym (Unused)', -54.00, 'software', 'Rewards Card ••9104', 'Recurring — low usage');
        mk(12, 'Adobe Creative Cloud', -59.99, 'software', 'Rewards Card ••9104', 'Recurring — overlaps Canva');
        mk(12, 'Canva Pro', -15.00, 'software', 'Rewards Card ••9104', 'Recurring subscription');

        mk(8, 'City Electric & Gas', -(118 + rand() * 38), 'utilities', 'Checking ••4821', 'Utility bill');
        mk(14, 'Fiber Internet 1Gbps', -75.00, 'utilities', 'Checking ••4821', 'Internet');

        mk(10, 'Bistro Downtown', -(68 + rand() * 45), 'entertainment', 'Rewards Card ••9104', 'Dinner & drinks');
        mk(17, 'AMC Theatres & Snacks', -(42 + rand() * 24), 'entertainment', 'Rewards Card ••9104', 'Movie night');
        mk(24, 'Craft Ramen & Friends', -(55 + rand() * 35), 'entertainment', 'Rewards Card ••9104', 'Dining out');

        mk(13, 'Amazon Marketplace', -(89 + rand() * 130), 'shopping', 'Rewards Card ••9104', 'Household & apparel');
        mk(21, 'Target', -(64 + rand() * 82), 'shopping', 'Rewards Card ••9104', 'Shopping');
        mk(16, 'Staples Office Supplies', -(28 + rand() * 34), 'office_supplies', 'Rewards Card ••9104', 'Work-from-home supplies');

        mk(20, 'Geico Auto Insurance', -142.00, 'insurance', 'Checking ••4821', 'Monthly auto');
        mk(26, 'Auto Loan Payment', -365.00, 'loan_debt', 'Checking ••4821', 'Vehicle payment');

        if (m === 3 || m === 7 || m === 11) {
          mk(19, 'Delta Air Lines', -(380 + rand() * 180), 'travel', 'Rewards Card ••9104', 'Flight booking');
          mk(20, 'Marriott Hotel', -(260 + rand() * 140), 'travel', 'Rewards Card ••9104', 'Weekend lodging');
        }
        // Duplicate charge anomaly in Dec & Oct for demo!
        if (m === 11) {
          mk(13, 'Amazon Marketplace', -142.18, 'shopping', 'Rewards Card ••9104', 'Check duplicate charge');
          mk(13, 'Amazon Marketplace', -142.18, 'shopping', 'Rewards Card ••9104', 'Possible duplicate');
        }
        if (m === 9) {
          mk(22, 'Unknown Merchant #8841', -89.99, 'misc', 'Rewards Card ••9104', 'Unrecognized charge');
        }
      }
      return tx.sort((a, b) => b.date.localeCompare(a.date));
    }

    // Business mode — rich 12-month dataset scaled by industry
    const baseRevMap = {
      restaurant: 54000, retail: 48000, construction: 76000, healthcare: 68000,
      agency: 58000, logistics: 64000, salon: 34000, realestate: 46000, tech: 72000
    };
    const baseRev = baseRevMap[industryId] || 52000;
    const payrollPct = ((industry.payrollBenchmark[0] + industry.payrollBenchmark[1]) / 2 + 5.8) / 100; // slightly above healthy benchmark so AuditManage finds savings!

    for (let m = 0; m < 12; m++) {
      const mm = pad(m + 1);
      const seasonal = 0.88 + 0.24 * Math.sin((m / 11) * Math.PI * 1.15);
      const rev = baseRev * seasonal * (0.95 + rand() * 0.12);
      const mk = (day, merchant, amount, category, account, deductible, notes = '') => {
        tx.push({
          id: `tx_${id++}`,
          date: `${year}-${mm}-${pad(Math.min(28, day))}`,
          merchant,
          amount: Number(amount.toFixed(2)),
          category,
          account,
          deductible: deductible !== undefined ? deductible : !!CATEGORIES[category]?.deductible,
          notes
        });
      };

      // Revenue deposits (weekly / bi-weekly)
      mk(5, 'Stripe / Merchant Batch Deposit', rev * 0.28, 'revenue', 'Business Checking ••2048', false, 'Sales batch');
      mk(12, 'Stripe / Merchant Batch Deposit', rev * 0.24, 'revenue', 'Business Checking ••2048', false, 'Sales batch');
      mk(19, 'Square / Invoice Settlements', rev * 0.25, 'revenue', 'Business Checking ••2048', false, 'Customer payments');
      mk(26, 'ACH Client Settlement', rev * 0.23, 'revenue', 'Business Checking ••2048', false, 'Monthly receipts');

      // Payroll (bi-weekly)
      const payrollHalf = rev * payrollPct * 0.5;
      mk(14, 'Gusto Payroll Run #1', -payrollHalf * 0.96, 'payroll', 'Payroll Checking ••1102', true, 'Wages & payroll tax');
      mk(28, 'Gusto Payroll Run #2 (incl. OT)', -payrollHalf * 1.04, 'payroll', 'Payroll Checking ••1102', true, 'Wages, OT & burden');

      // Rent & Utilities
      mk(1, 'Commerce Park Property LLC', -(rev * 0.082), 'rent', 'Business Checking ••2048', true, 'Facility lease');
      mk(8, 'Metro Electric & Water', -(680 + rand() * 240), 'utilities', 'Business Checking ••2048', true, 'Facility utilities');
      mk(10, 'Comcast Business Fiber', -189.00, 'utilities', 'Business Card ••7742', true, 'Office internet');

      // Inventory / COGS / Grocery
      const invLabel = industryId === 'restaurant' ? 'Sysco Foods Wholesale' : industryId === 'construction' ? 'Home Depot Pro Supply' : industryId === 'healthcare' ? 'McKesson Medical Supply' : 'Wholesale Inventory Vendor';
      mk(6, invLabel, -(rev * 0.125), 'inventory', 'Business Checking ••2048', true, 'Core inventory/materials');
      mk(17, industryId === 'restaurant' ? 'US Foods Supply' : 'Secondary Supplier Co.', -(rev * 0.095), 'inventory', 'Business Checking ••2048', true, 'Restock order');

      // Grocery & Breakroom / Catering
      mk(11, 'Costco Wholesale Breakroom', -(240 + rand() * 140), 'grocery', 'Business Card ••7742', false, 'Team snacks & groceries');
      mk(23, 'Whole Foods Market', -(118 + rand() * 85), 'grocery', 'Business Card ••7742', false, 'Team pantry / lunch');

      // Office Supplies
      mk(7, 'Staples Business Advantage', -(185 + rand() * 145), 'office_supplies', 'Business Card ••7742', true, 'Paper, toner, supplies');
      mk(21, 'Amazon Business Prime', -(210 + rand() * 190), 'office_supplies', 'Business Card ••7742', true, 'Desk & shipping supplies');

      // Fuel & Gas
      mk(4, 'Shell Fleet Card', -(340 + rand() * 140), 'fuel_gas', 'Fuel Card ••3390', true, 'Fleet & delivery gas');
      mk(18, 'Chevron Business Fuel', -(295 + rand() * 130), 'fuel_gas', 'Fuel Card ••3390', true, 'Company vehicle fuel');

      // Software & Subscriptions (with ghost/overlapping SaaS for AI Bo to catch!)
      mk(3, 'QuickBooks Online Plus', -90.00, 'software', 'Business Card ••7742', true, 'Accounting SaaS');
      mk(5, 'Slack Pro Team', -126.00, 'software', 'Business Card ••7742', true, 'Team chat');
      mk(9, 'Google Workspace Business', -108.00, 'software', 'Business Card ••7742', true, 'Email & Drive');
      mk(12, 'Adobe Creative Cloud Teams', -179.98, 'software', 'Business Card ••7742', true, 'Design suite (3 seats — 1 idle)');
      mk(15, 'Legacy CRM Pro (Unused?)', -149.00, 'software', 'Business Card ••7742', true, 'Overlaps HubSpot Starter');
      mk(16, 'HubSpot Starter CRM', -95.00, 'software', 'Business Card ••7742', true, 'Sales CRM');
      mk(20, 'Zoom Workplace Pro', -64.00, 'software', 'Business Card ••7742', true, 'Video calls (overlaps Meet)');

      // Marketing, Entertainment, Shopping, Travel
      mk(13, 'Meta Ads Manager', -(620 + rand() * 480), 'marketing', 'Business Card ••7742', true, 'Social ad campaigns');
      mk(22, 'Google Ads Search', -(490 + rand() * 340), 'marketing', 'Business Card ••7742', true, 'Local search ads');
      mk(15, 'Bistro Client Entertainment', -(215 + rand() * 165), 'entertainment', 'Business Card ••7742', false, 'Client dinner / outing');
      mk(24, 'Best Buy / Retail Equipment', -(160 + rand() * 240), 'shopping', 'Business Card ••7742', false, 'Retail gear & miscellaneous');

      if (m % 2 === 1) {
        mk(19, 'Delta Air Lines', -(420 + rand() * 260), 'travel', 'Business Card ••7742', true, 'Regional trip flight');
        mk(20, 'Hilton Garden Inn', -(290 + rand() * 150), 'travel', 'Business Card ••7742', true, 'Trade conference hotel');
      }

      // Insurance, Maintenance, Professional Services, Loan, Taxes
      mk(2, 'Next Commercial Insurance', -(485 + rand() * 90), 'insurance', 'Business Checking ••2048', true, 'General liability & workers comp');
      mk(25, 'Apex Repairs & HVAC', -(190 + rand() * 260), 'maintenance', 'Business Checking ••2048', true, 'Preventive service');
      mk(27, 'Equipment Term Loan', -920.00, 'loan_debt', 'Business Checking ••2048', false, 'Principal + interest');
      if (m === 2 || m === 5 || m === 8 || m === 11) {
        mk(15, 'IRS Estimated Tax Payment', -(rev * 0.095), 'taxes', 'Business Checking ••2048', false, 'Quarterly estimated tax');
        mk(18, 'Harbor CPA & Legal', -650.00, 'professional_services', 'Business Checking ••2048', true, 'Advisory & filings');
      }

      // Plant realistic anomalies so AI Bo & Anomaly Detector shine immediately
      if (m === 11) {
        mk(14, 'Staples Business Advantage', -248.60, 'office_supplies', 'Business Card ••7742', true, 'Auto-detected possible duplicate');
        mk(14, 'Staples Business Advantage', -248.60, 'office_supplies', 'Business Card ••7742', true, 'Auto-detected possible duplicate');
      }
      if (m === 10) {
        mk(19, 'POS Vendor Surcharge Fee', -412.50, 'misc', 'Business Checking ••2048', true, 'Unexpected fee spike');
      }
      if (m === 8) {
        mk(22, 'Emergency Rush Courier', -365.00, 'travel', 'Business Card ••7742', true, 'Late order penalty');
      }
    }

    return tx.sort((a, b) => b.date.localeCompare(a.date));
  }

  function generateSampleShifts(industryId) {
    const industry = INDUSTRIES[industryId] || INDUSTRIES.restaurant;
    if (!industry.employees || !industry.employees.length) return [];
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const shifts = [];
    let sid = 1;

    // Deliberately include 1 burnout risk (50+ hrs / 6 days) and 1 overstaffed Tue/Wed overlap block so optimizer demonstrates tangible savings!
    industry.employees.forEach((emp, idx) => {
      if (idx === 0) {
        // Manager / Lead overworked — 6 consecutive days, 54 hours -> Burnout Alert!
        days.slice(0, 6).forEach((day, dIdx) => {
          shifts.push({ id: `sh_${sid++}`, empId: emp.id, day, start: 8, end: dIdx === 4 ? 18 : 17 });
        });
      } else if (idx === 1) {
        // 5 long days + Saturday clopening risk
        shifts.push({ id: `sh_${sid++}`, empId: emp.id, day: 'Tue', start: 9, end: 18 });
        shifts.push({ id: `sh_${sid++}`, empId: emp.id, day: 'Wed', start: 9, end: 18 });
        shifts.push({ id: `sh_${sid++}`, empId: emp.id, day: 'Thu', start: 10, end: 20 });
        shifts.push({ id: `sh_${sid++}`, empId: emp.id, day: 'Fri', start: 13, end: 22 });
        shifts.push({ id: `sh_${sid++}`, empId: emp.id, day: 'Sat', start: 7, end: 17 }); // Short 9h rest!
      } else if (idx === 2) {
        // Overstaffed slow Tue & Wed afternoon
        ['Tue', 'Wed', 'Thu', 'Fri', 'Sat'].forEach(day => {
          shifts.push({ id: `sh_${sid++}`, empId: emp.id, day, start: day === 'Tue' || day === 'Wed' ? 12 : 11, end: 19 });
        });
      } else if (idx === 3) {
        ['Tue', 'Wed', 'Thu', 'Fri'].forEach(day => {
          shifts.push({ id: `sh_${sid++}`, empId: emp.id, day, start: 11, end: 18 });
        });
      } else if (idx === 4) {
        ['Mon', 'Tue', 'Wed', 'Fri', 'Sat'].forEach(day => {
          shifts.push({ id: `sh_${sid++}`, empId: emp.id, day, start: 12, end: 18 });
        });
      } else {
        ['Wed', 'Thu', 'Fri', 'Sat'].forEach(day => {
          shifts.push({ id: `sh_${sid++}`, empId: emp.id, day, start: 12, end: 19 });
        });
      }
    });
    return shifts;
  }

  function generateSampleMileage(mode) {
    if (mode === 'personal') {
      return [
        { id: 'ml_1', date: '2026-12-27', vehicle: 'Honda Civic (242k)', purpose: 'Freelance client meeting', miles: 38, fuelCost: 6.20, mpg: 32, category: 'Business' },
        { id: 'ml_2', date: '2026-12-21', vehicle: 'Honda Civic (242k)', purpose: 'Grocery & errands loop', miles: 16, fuelCost: 2.60, mpg: 31, category: 'Personal' },
        { id: 'ml_3', date: '2026-12-16', vehicle: 'Honda Civic (242k)', purpose: 'Co-working & print pickup', miles: 24, fuelCost: 3.90, mpg: 33, category: 'Business' },
        { id: 'ml_4', date: '2026-12-08', vehicle: 'Honda Civic (242k)', purpose: 'Airport drop-off trip', miles: 64, fuelCost: 10.40, mpg: 34, category: 'Personal' },
        { id: 'ml_5', date: '2026-11-26', vehicle: 'Honda Civic (242k)', purpose: 'Side-hustle supply run', miles: 47, fuelCost: 7.75, mpg: 30, category: 'Business' }
      ];
    }
    return [
      { id: 'ml_1', date: '2026-12-29', vehicle: 'Ford Transit Van #1', purpose: 'Supplier pickup & stock drop', miles: 86, fuelCost: 18.40, mpg: 16.5, category: 'Business' },
      { id: 'ml_2', date: '2026-12-24', vehicle: 'Toyota Tacoma #2', purpose: 'Client site audit & quote', miles: 64, fuelCost: 12.10, mpg: 19.2, category: 'Business' },
      { id: 'ml_3', date: '2026-12-19', vehicle: 'Ford Transit Van #1', purpose: 'Catering / bulk delivery route', miles: 112, fuelCost: 24.50, mpg: 15.8, category: 'Business' },
      { id: 'ml_4', date: '2026-12-14', vehicle: 'Owner SUV', purpose: 'Bank deposit & CPA drop-off', miles: 28, fuelCost: 5.20, mpg: 21.0, category: 'Business' },
      { id: 'ml_5', date: '2026-12-09', vehicle: 'Owner SUV', purpose: 'Personal weekend trip', miles: 94, fuelCost: 17.80, mpg: 22.1, category: 'Personal' },
      { id: 'ml_6', date: '2026-11-28', vehicle: 'Ford Transit Van #1', purpose: 'Emergency rush courier run', miles: 145, fuelCost: 34.20, mpg: 14.9, category: 'Business' }
    ];
  }

  const SAMPLE_TEAM = [
    { id: 'u1', name: 'Alex Morgan', email: 'alex@yourbusiness.com', role: 'owner', status: 'Active', lastActive: 'Just now' },
    { id: 'u2', name: 'Jordan Lee', email: 'jordan@yourbusiness.com', role: 'finance', status: 'Active', lastActive: '2 hrs ago' },
    { id: 'u3', name: 'Marcus Rivera', email: 'marcus@yourbusiness.com', role: 'ops', status: 'Active', lastActive: 'Yesterday' }
  ];

  const STATE_TAX_RATES = [
    { code: 'TX', name: 'Texas (No State Income Tax)', rate: 0, salesTax: 6.25 },
    { code: 'FL', name: 'Florida (No State Income Tax)', rate: 0, salesTax: 6.0 },
    { code: 'NV', name: 'Nevada (No State Income Tax)', rate: 0, salesTax: 6.85 },
    { code: 'WA', name: 'Washington (No State Income Tax)', rate: 0, salesTax: 6.5 },
    { code: 'WY', name: 'Wyoming (No State Income Tax)', rate: 0, salesTax: 4.0 },
    { code: 'TN', name: 'Tennessee (No State Income Tax)', rate: 0, salesTax: 7.0 },
    { code: 'CA', name: 'California', rate: 9.3, salesTax: 7.25 },
    { code: 'NY', name: 'New York', rate: 6.85, salesTax: 4.0 },
    { code: 'NJ', name: 'New Jersey', rate: 6.37, salesTax: 6.625 },
    { code: 'IL', name: 'Illinois', rate: 4.95, salesTax: 6.25 },
    { code: 'PA', name: 'Pennsylvania', rate: 3.07, salesTax: 6.0 },
    { code: 'OH', name: 'Ohio', rate: 3.5, salesTax: 5.75 },
    { code: 'GA', name: 'Georgia', rate: 5.39, salesTax: 4.0 },
    { code: 'NC', name: 'North Carolina', rate: 4.25, salesTax: 4.75 },
    { code: 'MI', name: 'Michigan', rate: 4.25, salesTax: 6.0 },
    { code: 'CO', name: 'Colorado', rate: 4.4, salesTax: 2.9 },
    { code: 'AZ', name: 'Arizona', rate: 2.5, salesTax: 5.6 },
    { code: 'VA', name: 'Virginia', rate: 5.75, salesTax: 5.3 },
    { code: 'MA', name: 'Massachusetts', rate: 5.0, salesTax: 6.25 },
    { code: 'OR', name: 'Oregon', rate: 8.75, salesTax: 0 }
  ];

  const ENTITY_TYPES = [
    { id: 'sole_prop', label: 'Sole Proprietor / Single-Member LLC', fedRate: 22, seTaxRate: 15.3, employerFicaRate: 0, desc: 'Pass-through Schedule C + self-employment tax.' },
    { id: 's_corp', label: 'S-Corp / Multi-Member LLC', fedRate: 21, seTaxRate: 0, employerFicaRate: 7.65, desc: 'Pass-through distributions + employer FICA on payroll.' },
    { id: 'c_corp', label: 'C-Corporation', fedRate: 21, seTaxRate: 0, employerFicaRate: 7.65, desc: 'Flat 21% federal corporate rate + employer payroll tax.' },
    { id: 'personal', label: 'Individual / Personal (W-2 / 1099)', fedRate: 22, seTaxRate: 0, employerFicaRate: 0, desc: 'Personal federal & state income tax tracking.' }
  ];

  // Maps AuditManage spending categories to IRS-style tax deduction lines & default deductibility %
  const IRS_WRITE_OFF_MAP = {
    payroll: { line: 'Line 26 — Wages & Payroll', defaultPct: 100, note: 'Ordinary & necessary employee wages' },
    rent: { line: 'Line 20b — Rent / Lease', defaultPct: 100, note: 'Commercial office, retail, or facility lease' },
    inventory: { line: 'Part III — Cost of Goods Sold', defaultPct: 100, note: 'Direct inventory, food cost, or job materials' },
    office_supplies: { line: 'Line 18 — Office Expense', defaultPct: 100, note: 'Supplies, paper, toner, shipping & small gear' },
    fuel_gas: { line: 'Line 9 — Car & Truck (Actual Fuel)', defaultPct: 100, note: 'Track either Actual Fuel OR Standard Mileage (not both)' },
    travel: { line: 'Line 24a — Business Travel', defaultPct: 100, note: 'Flights, lodging & business transit' },
    entertainment: { line: 'Line 24b — Business Meals (50% Rule)', defaultPct: 50, note: 'IRS limits most business meals to 50%; pure entertainment is 0%' },
    software: { line: 'Line 27a — Software & SaaS', defaultPct: 100, note: 'Business software, cloud & tools' },
    marketing: { line: 'Line 8 — Advertising & Marketing', defaultPct: 100, note: 'Digital ads, promos & branding' },
    utilities: { line: 'Line 25 — Utilities & Internet', defaultPct: 100, note: 'Facility electric, water, phone & fiber' },
    insurance: { line: 'Line 15 — Business Insurance', defaultPct: 100, note: 'Liability, property & workers comp' },
    maintenance: { line: 'Line 21 — Repairs & Maintenance', defaultPct: 100, note: 'Upkeep, HVAC & equipment service' },
    professional_services: { line: 'Line 17 — Legal & Professional', defaultPct: 100, note: 'CPA, accounting & legal fees' },
    grocery: { line: 'Personal / Breakroom Check', defaultPct: 0, note: 'Usually non-deductible unless documented team pantry/event' },
    shopping: { line: 'Line 27a — Review Business Use', defaultPct: 0, note: 'Only deductible if strictly business equipment/materials' },
    loan_debt: { line: 'Interest Only — Review Statement', defaultPct: 0, note: 'Loan principal is not deductible; only the interest portion is' },
    taxes: { line: 'Line 23 — Tax Payment (Already Paid)', defaultPct: 0, note: 'Tracked against your tax balance owed (Federal income tax isn\'t deductible)' },
    misc: { line: 'Line 27a — Other / Unclassified', defaultPct: 0, note: 'Review receipt & purpose before claiming' }
  };

  const FAQS = [
    { q: 'What bank statement formats can I upload?', a: 'AuditManage supports CSV exports from virtually every bank and credit card (Chase, Bank of America, Wells Fargo, Capital One, Amex, Mercury, QuickBooks, Stripe, and more). In this live demo you can drag and drop any real CSV bank statement and watch it auto-categorize immediately — or explore preloaded 12-month datasets.' },
    { q: 'How does the 2-week free trial work?', a: 'Every plan ($20, $50, and $130/mo) starts with a full 14-day free trial. You can test statement audits, spreadsheet exports, tax owed & write-offs, payroll insights, scheduling, gas & mileage tracking, and AI Bo before you ever pay a dollar. Cancel anytime in one click.' },
    { q: 'Can individuals use AuditManage, or is it only for businesses?', a: 'Both! Switch to "Individual / Personal Finance" mode on the $20/mo Starter plan to audit groceries, entertainment, travel, shopping, fuel, subscriptions, and tax deductions. Switch to any business industry field to unlock payroll, state/federal tax tracking, missing-role checklists, and smart shift scheduling.' },
    { q: 'How do tax owed tracking and tax write-offs work?', a: 'Pick your entity type (Sole Prop, S-Corp, C-Corp, or Individual) and state. AuditManage calculates estimated Federal, State, Self-Employment/Payroll, and Sales taxes owed, subtracts payments already recorded on your bank statement or logged manually, and applies finance-manager write-off rules (100% ordinary business, 50% meals rule, mileage, home office & Section 179 equipment) to lower your taxable income and export a CPA-ready packet.' },
    { q: 'How do user access levels differ between $20, $50, and $130?', a: 'Starter ($20/mo) includes 1 user login. Business Growth ($50/mo) supports up to 5 users with role permissions (Owner, Finance Manager, Ops Manager, Bookkeeper/CPA, Staff). Enterprise ($130/mo) includes up to 25 users across multiple departments/locations plus external CPA access and activity logs.' },
    { q: 'How does AI Bo detect burnout and wasted payroll?', a: 'AI Bo inspects weekly hours per employee, consecutive days worked, short turnaround ("clopening") rest periods under 10 hours, and compares your hourly labor count against your industry\'s peak-hour demand curve so you can trim slow-hour overlap without hurting service.' },
    { q: 'Is my financial data kept private?', a: 'Yes. In this interactive workspace, all uploaded bank statements and audits run 100% locally in your browser — nothing leaves your device. For production teams, AuditManage uses read-only statement ingestion and bank-grade encryption.' }
  ];

  return {
    CATEGORIES,
    MONTHS,
    PLANS,
    ROLE_DEFINITIONS,
    INDUSTRIES,
    STATE_TAX_RATES,
    ENTITY_TYPES,
    IRS_WRITE_OFF_MAP,
    SAMPLE_TEAM,
    FAQS,
    generateSampleTransactions,
    generateSampleShifts,
    generateSampleMileage
  };
})();
