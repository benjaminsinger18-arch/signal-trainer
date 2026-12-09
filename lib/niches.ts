// Niches under each job, and what recruiters in each one screen for. The job bar applies to
// everyone in the job; a picked niche adds its own tools, proof and numbers on top.
// Keys are job labels from lib/targets.ts; "industry:job" overrides a job label that means
// something different by industry (Sales in medtech vs. CPG).
//
// Each bar reads: tools | proof | numbers. Short on purpose: it goes into every grading prompt.

type Bar = { bar: string; niches: Record<string, string> };

const NICHES: Record<string, Bar> = {
  // Financial services
  "Investment Banking": {
    bar: "Excel modeling, DCF, comps, precedents, LBO, PitchBook/CapIQ, PowerPoint | finance internships (boutique, MM, corporate finance, PE/VC), student fund, deal or valuation work, technicals | deal sizes ($M), models built, pitches supported",
    niches: {
      "M&A": "accretion/dilution, merger models, sell-side and buy-side process work | live deals, pitch books, buyer lists | deal value, number of buyers contacted",
      "Leveraged Finance": "LBO, credit stats, debt capacity, covenants | credit or ratings work, distressed or HY research | leverage multiples, tranche sizes",
      "Equity & Debt Capital Markets": "IPO/follow-on/bond pricing, comps, market updates | capital markets desk exposure, market commentary | offering sizes, spreads",
      "Restructuring": "13-week cash flow, liquidation analysis, capital structure, bankruptcy process | distressed investing, credit research | claim sizes, recoveries",
      "Coverage (Tech, Healthcare, FIG, Energy...)": "sector models and KPIs (SaaS ARR, FIG book value, NAV for energy) | sector research, stock pitches in that sector | sector-specific metrics",
    },
  },
  "Sales & Trading": {
    bar: "markets knowledge, Excel/VBA, Python, Bloomberg | trading competitions, market pitches, a tracked personal or fund portfolio, quant coursework | P&L, returns vs. benchmark, competition rank",
    niches: {
      "Equities": "single-stock and index flows, options basics | stock pitches, trading game ranks | returns, hit rate",
      "Fixed Income & Rates": "duration, yield curve, swaps | macro or rates views written up | bp moves, DV01",
      "FX & Commodities": "macro drivers, carry, futures | macro trade ideas tracked over time | P&L on tracked ideas",
      "Structured Products & Derivatives": "Greeks, pricing models, Python | pricers or backtests built | model accuracy, backtest results",
      "Sales (Institutional)": "client coverage, market color, pitching ideas | client-facing roles, persuasive pitches | accounts covered, ideas pitched",
    },
  },
  "Wealth Management": {
    bar: "financial planning, portfolio construction, CRM, SIE/Series 7/66 progress, CFP track | client-facing finance roles, book-building, advisor internships | AUM supported, clients served, assets raised",
    niches: {
      "Private Wealth (UHNW)": "estate and tax basics, alternatives | work with high-net-worth clients, private bank internships | client AUM",
      "Financial Planning (RIA)": "planning software (eMoney, MoneyGuide), CFP coursework | plans built for real clients | plans delivered, retention",
      "Advisor Sales & Prospecting": "cold outreach, CRM | prospect lists, seminars run | meetings booked, assets brought in",
    },
  },
  "Investing (PE, Hedge Funds, Asset Mgmt)": {
    bar: "LBO and three-statement models, valuation, Bloomberg/CapIQ | stock pitches with a thesis and a track record, investment club, prior IB/PE/VC internship | returns, pitch rank, deal or fund size",
    niches: {
      "Private Equity": "LBO, due diligence, portfolio monitoring | IB or PE internship, deal memos | deal EV, IRR/MOIC",
      "Hedge Funds (Long/Short)": "fundamental research, variant views, short theses | written pitches with outcomes, personal portfolio | returns vs. benchmark",
      "Venture Capital": "market maps, founder sourcing, cap tables | sourcing pipeline, startup experience, memos | companies sourced, deals reviewed",
      "Asset Management (Long-Only)": "equity research, portfolio analytics, CFA progress | research reports, student fund | AUM, performance vs. index",
      "Quant Investing": "Python, statistics, backtesting, factor models | research or Kaggle-style results, backtests | Sharpe, out-of-sample results",
    },
  },
  "Commercial Banking & Credit": {
    bar: "credit analysis, spreading financials, ratio analysis, Moody's/RMA | credit training, underwriting internships, credit memos | loan sizes, portfolio size, DSCR",
    niches: {
      "Corporate & Middle Market Lending": "cash-flow lending, covenants | credit memos, relationship support | loan sizes",
      "Credit Risk & Underwriting": "risk ratings, PD/LGD basics | portfolio reviews | loans reviewed, loss rates",
      "Treasury Management": "cash management products, payments | client onboarding | clients onboarded, balances",
    },
  },
  "Risk & Compliance": {
    bar: "regulations (KYC/AML, SOX, Basel), risk frameworks, Excel/SQL | compliance or audit internships, controls testing, investigations | cases reviewed, issues found, losses avoided",
    niches: {
      "AML & Financial Crimes": "KYC/CDD, transaction monitoring, ACAMS | alert reviews, SAR support | alerts closed, accuracy",
      "Market & Credit Risk": "VaR, stress testing, Python/SQL | risk models or reports | exposures monitored, model accuracy",
      "Regulatory Compliance": "policies, regulatory change, testing | compliance reviews, gap analyses | findings, remediation",
      "Operational Risk & Controls": "RCSA, controls testing, SOX | controls tested | controls tested, issues remediated",
    },
  },
  "FP&A": {
    bar: "Excel modeling, budgeting and forecasting, variance analysis, ERP/BI (NetSuite, Adaptive, Anaplan, Power BI) | finance internships, models used by managers, budget ownership | budget size, forecast accuracy, savings found",
    niches: {
      "Corporate FP&A": "three-statement and driver models, board decks | monthly close and forecast work | budget size, variance explained",
      "Business Unit Finance": "unit economics, pricing, partnering with operators | decisions changed by his analysis | margin or cost impact",
      "Strategic Finance": "long-range plans, scenario models, investor metrics | fundraising or M&A support | plan size, metrics owned",
    },
  },
  "Data & Analytics": {
    bar: "SQL, Python or R, Excel, Tableau/Power BI, statistics | analyses that changed a decision, dashboards people use, data projects with real data | rows or users, time saved, revenue or cost impact",
    niches: {
      "Business Intelligence & Dashboards": "SQL, Tableau/Power BI, data modeling | dashboards adopted by a team | users, reports automated, hours saved",
      "Analytics Engineering": "dbt, SQL, warehouses (Snowflake, BigQuery), pipelines | pipelines and models in production | tables, freshness, reliability",
      "Product & Experimentation Analytics": "A/B tests, funnels, SQL, causal reasoning | experiments designed and read | lift, sample size",
      "Data Science & Modeling": "Python, ML (scikit-learn), forecasting | models used by others | accuracy, lift, value",
    },
  },
  "finance:Data & Analytics": {
    bar: "SQL, Python, Excel, Tableau, statistics, financial data (Bloomberg, FactSet) | analyses for risk, trading, lending or customers | portfolio size, accuracy, losses avoided",
    niches: {
      "Credit & Fraud Analytics": "scorecards, fraud rules, SQL | models or rules shipped | loss rate, false positives",
      "Quant & Market Data": "Python, time series, pricing data | research or backtests | accuracy, Sharpe",
      "Customer & Marketing Analytics": "segmentation, churn, SQL | campaigns analyzed | lift, retention",
    },
  },

  // Consulting & professional services
  "Management Consulting": {
    bar: "case interviews, structured problem solving, Excel, PowerPoint, market sizing | consulting club or case competition, strategy or client-facing internships, leadership | competition placement, client recommendations adopted, savings or revenue found",
    niches: {
      "Strategy (MBB & Tier 2)": "hypothesis-driven work, synthesis | case wins, selective programs, strategy internships | cases placed, recommendations adopted",
      "Operations & Supply Chain": "process mapping, lean, cost models | operations projects with measured savings | cost cut, cycle time",
      "Public Sector Consulting": "policy analysis, program evaluation | government or nonprofit projects | budgets covered, outcomes",
      "Healthcare Consulting": "payer/provider economics, life sciences | healthcare projects or research | patients, costs",
      "Boutique & Economic Consulting": "econometrics, Stata/R, litigation support | research assistant work | analyses delivered",
    },
  },
  "Technology Consulting": {
    bar: "systems implementation, cloud (AWS/Azure), ERP/CRM (SAP, Salesforce), agile, SQL | IT or implementation internships, tech projects shipped for clients | users, systems migrated, cost saved",
    niches: {
      "ERP & CRM Implementation": "SAP, Oracle, Salesforce, Workday certs | implementation or admin work | users, modules",
      "Cloud & Data Strategy": "AWS/Azure certs, data platforms | migrations, data projects | workloads moved, cost saved",
      "Digital Transformation": "process redesign, product thinking | digital projects shipped | adoption, time saved",
    },
  },
  Audit: {
    bar: "GAAP, audit procedures, Excel, CPA progress (150 hours, exam sections) | accounting internships, Beta Alpha Psi, VITA or local CPA work | GPA in accounting, engagements, sections passed",
    niches: {
      "External Audit": "substantive testing, workpapers | Big 4 or regional audit internship | clients, accounts tested",
      "Internal Audit & SOX": "controls testing, COSO | internal audit work | controls tested, findings",
      "IT Audit": "ITGCs, SOC reports, CISA track | IT controls work | systems tested",
    },
  },
  Tax: {
    bar: "tax code basics, returns (corporate, partnership, individual), tax software, CPA progress | tax internships, VITA, returns prepared | returns prepared, refunds or savings",
    niches: {
      "Corporate & Partnership Tax": "1120/1065, provisions (ASC 740) | compliance work | returns, entities",
      "International Tax": "transfer pricing, cross-border | research or global firm work | jurisdictions",
      "Private Client Tax": "individual, trust and estate returns | VITA, wealth firm work | returns prepared",
    },
  },
  "Deal Advisory & Valuation": {
    bar: "valuation (DCF, comps), quality of earnings, Excel, accounting | transaction services or valuation internships, CFA/CPA progress | deal values, models built",
    niches: {
      "Transaction Services (QoE)": "quality of earnings, working capital, diligence | diligence work | deal sizes",
      "Valuation": "409A, purchase price allocation, impairment | valuation models | companies valued",
      "Restructuring Advisory": "cash flow forecasts, turnaround | distressed work | liabilities, savings",
    },
  },
  "Risk Advisory": {
    bar: "risk frameworks, controls, regulation, cyber basics | risk or audit internships, controls work | controls tested, risks found",
    niches: {
      "Financial Services Risk": "Basel, model risk, regulatory reviews | bank risk work | models reviewed",
      "Enterprise Risk & Controls": "ERM, SOX, process risk | controls projects | issues remediated",
      "Third-Party & ESG Risk": "vendor risk, ESG reporting | assessments run | vendors assessed",
    },
  },
  "Forensic Accounting": {
    bar: "accounting, investigations, data analysis (Excel, SQL, IDEA), CFE/CPA track | audit or investigations work | cases, dollars traced",
    niches: {
      "Fraud Investigations": "interviews, document review, CFE | investigations | cases, losses found",
      "Litigation & Disputes": "damages models, expert support | dispute analyses | claims sized",
      "Forensic Data Analytics": "SQL, Python, e-discovery | data reviews | records analyzed",
    },
  },
  Cybersecurity: {
    bar: "networking, Security+, cloud security, SIEM (Splunk), Python | CTFs, home labs, SOC or security internships | CTF ranks, incidents handled, vulnerabilities found",
    niches: {
      "Security Operations (SOC)": "SIEM, incident response, threat hunting | alert triage, home labs | alerts handled, response time",
      "Penetration Testing": "Burp, Kali, OSCP track | CTFs, bug bounties | vulnerabilities found, CTF rank",
      "GRC": "NIST, ISO 27001, SOC 2 | policy and audit work | controls mapped, audits passed",
      "Cloud Security": "AWS/Azure security, IAM | misconfigs fixed | accounts secured",
    },
  },
  HR: {
    bar: "HRIS (Workday), recruiting, people analytics, SHRM | HR internships, recruiting or onboarding owned | hires, time to fill, retention",
    niches: {
      "Human Capital Consulting": "org design, change management, workforce analytics | HR projects for clients | employees covered",
      "Talent Acquisition": "sourcing, ATS, interviewing | hires made | roles filled, time to fill",
      "People Analytics": "SQL, Excel, surveys | analyses that changed HR policy | employees, attrition",
    },
  },
  "consulting:Data & Analytics": {
    bar: "SQL, Python, Tableau/Power BI, Alteryx, cloud data tools | client analytics projects, dashboards, data competitions | data size, decisions changed, value found",
    niches: {
      "Analytics Consulting": "client-facing analytics, storytelling | client deliverables | value identified",
      "Data Engineering": "pipelines, cloud warehouses | pipelines built | data volume, reliability",
      "AI & Automation": "ML, LLM apps, RPA | automations shipped | hours saved",
    },
  },

  // Tech (big tech and startups share the jobs)
  "Frontend Engineering": {
    bar: "JavaScript/TypeScript, React or similar, HTML/CSS, accessibility, testing, Git | shipped web apps with real users, SWE internships, open source | users, performance (load time, Lighthouse), PRs merged",
    niches: {
      "Web Apps (React/Next.js)": "React, Next.js, state, APIs | full apps deployed | users, load time",
      "Mobile (iOS/Android/React Native)": "Swift, Kotlin, React Native | apps in the App Store or Play Store | downloads, ratings, crash rate",
      "Design Systems & UI": "component libraries, accessibility, Storybook | components others use | adoption, a11y scores",
      "Full-Stack": "frontend plus APIs and databases | end-to-end products | users, uptime",
    },
  },
  "Backend Engineering": {
    bar: "Python/Java/Go/C++, data structures and algorithms, APIs, SQL and NoSQL, cloud, Git | SWE internships, shipped services, research, open source, hackathons | requests or users, latency, scale, uptime",
    niches: {
      "Distributed Systems & Infrastructure": "Go/Java/C++, Kubernetes, queues, cloud | systems at scale | QPS, latency, uptime",
      "AI/ML Engineering": "PyTorch, LLM APIs, RAG, evals, MLOps | models or AI apps in use, research | accuracy, users, cost per call",
      "Payments & Fintech": "transactions, idempotency, security | payment or ledger systems | volume, error rate",
      "Data Engineering": "Spark, Airflow, SQL, warehouses | pipelines in production | data volume, freshness",
      "Security Engineering": "auth, crypto basics, threat modeling | security tools or findings | vulnerabilities fixed",
      "Platform & DevOps": "CI/CD, Terraform, observability | infra others rely on | deploy time, incidents",
    },
  },
  "Data Science & Analytics": {
    bar: "Python, SQL, statistics, ML (scikit-learn), experimentation, visualization | data internships, research, Kaggle or projects on real data, analyses that changed decisions | accuracy, lift, revenue or users affected",
    niches: {
      "Product Analytics": "SQL, A/B testing, funnels, metrics design | experiments run, dashboards | lift, users",
      "Machine Learning": "Python, PyTorch/TensorFlow, model deployment | models shipped or published | accuracy, latency",
      "Data Engineering": "Spark, Airflow, dbt, warehouses | pipelines in production | data volume, reliability",
      "Research Science": "publications, statistics, causal inference | papers, labs | citations, results",
    },
  },
  "Product Management": {
    bar: "user research, specs/PRDs, prioritization, SQL or analytics, basic technical depth | products shipped with users, APM-style internships, startups or projects he led | users, retention, revenue, launches",
    niches: {
      "Consumer Product": "growth loops, user research, experiments | consumer apps launched | DAU/MAU, retention",
      "B2B / SaaS Product": "customer discovery, roadmaps, pricing | B2B tools shipped | customers, ARR",
      "Technical / Platform PM": "APIs, developer tools, CS background | platforms or APIs shipped | developers, adoption",
      "AI Product": "LLM products, evals, prompt design | AI features shipped | usage, quality",
      "Growth PM": "funnels, A/B tests, analytics | experiments run | conversion lift",
    },
  },
  Design: {
    bar: "Figma, user research, prototyping, a portfolio with case studies | design internships, shipped work with users, process shown (research to result) | users, conversion or usability improvements",
    niches: {
      "Product / UX Design": "user flows, research, usability tests | shipped product case studies | task success, conversion",
      "UI & Visual Design": "visual systems, typography, design systems | polished interface work | adoption",
      "UX Research": "interviews, surveys, synthesis | studies that changed a product | participants, decisions",
      "Brand & Marketing Design": "Adobe, brand systems, motion | campaigns and brand work | reach, engagement",
    },
  },
  "GTM (Sales, Partnerships, Success)": {
    bar: "CRM (Salesforce, HubSpot), prospecting, discovery, negotiation | quota-carrying or sales internships, deals closed, partnerships signed, customer accounts owned | quota attainment, pipeline $, deals, retention",
    niches: {
      "SDR / BDR": "cold outreach, sequencing tools (Outreach, Apollo) | meetings booked | meetings, pipeline $",
      "Account Executive": "discovery, demos, closing | deals closed | revenue, quota %",
      "Partnerships & BD": "partner deals, co-marketing | partnerships signed | partners, revenue sourced",
      "Customer Success": "onboarding, renewals, health scores | accounts managed | retention, NRR, NPS",
      "Solutions Engineering": "demos, technical scoping, APIs | technical sales support | deals supported, win rate",
    },
  },
  Marketing: {
    bar: "analytics (GA4), paid channels, CRM/email, content, SQL or Excel | campaigns he ran with results, growth experiments, his own audience | CAC, conversion, signups, revenue, reach",
    niches: {
      "Growth Marketing": "experiments, funnels, paid acquisition | growth experiments run | CAC, conversion lift",
      "Product Marketing": "positioning, launches, competitive analysis | launches owned | adoption, win rate",
      "Content & SEO": "SEO tools, writing, editorial calendars | content with traffic | organic traffic, rankings",
      "Performance Marketing": "Google/Meta Ads, attribution | paid budgets managed | ROAS, CPA",
      "Lifecycle & CRM": "email, segmentation, retention | lifecycle programs | retention, open/click rates",
    },
  },
  "Operations & Strategy": {
    bar: "Excel/SQL, process design, project management, financial models | bizops or consulting-style projects, things he ran end to end | cost saved, time saved, revenue affected",
    niches: {
      "BizOps & Strategy": "analysis for leadership, planning | strategy projects | decisions, revenue",
      "Chief of Staff": "cross-functional projects, exec communication | initiatives run for leaders | initiatives shipped",
      "Revenue Operations": "Salesforce, pipeline analytics, forecasting | sales ops tools | forecast accuracy",
      "Supply & Marketplace Ops": "supply/demand balancing, SQL | marketplace or logistics ops | fill rate, cost",
    },
  },

  // Consumer & retail
  "Brand & Marketing": {
    bar: "brand strategy, consumer insights (Nielsen, surveys), P&L basics, social and digital | brand internships (CPG, retail), campaigns he ran, product launches | sales, share, reach, engagement",
    niches: {
      "CPG Brand Management": "Nielsen/IRI, pricing, trade promotion | brand or ABM internships | volume, share, margin",
      "Fashion & Beauty Marketing": "influencer, social, launches | campaigns and launches | sell-through, engagement",
      "Digital & Social Marketing": "Meta/TikTok ads, content, analytics | campaigns run | ROAS, followers, engagement",
      "Consumer Insights": "surveys, segmentation, Qualtrics | research that shaped a decision | respondents, decisions",
    },
  },
  "consumer:Sales": {
    bar: "account management, category data (Nielsen/IRI), negotiation, Excel | sales internships, customer accounts, retail selling | sales $, growth %, distribution points",
    niches: {
      "CPG Key Accounts": "retailer partnerships, category reviews | account work with a named retailer | sales growth, distribution",
      "Category Management": "planograms, assortment, syndicated data | category analyses | category growth",
      "Wholesale & Field Sales": "territory, store visits | territories covered | stores, revenue",
    },
  },
  "Merchandising & Buying": {
    bar: "assortment planning, open-to-buy, Excel, trend analysis | retail or buying internships, store work | sell-through, margin, inventory turns",
    niches: {
      "Buying": "vendor negotiation, assortment | buying work | sell-through, margin",
      "Planning & Allocation": "OTB, forecasting, Excel | allocation models | inventory turns, stockouts",
      "Visual Merchandising": "store layout, displays | displays built | sales lift",
    },
  },
  "E-commerce": {
    bar: "Shopify, Amazon Seller Central, GA4, paid and email | an online store he ran, e-com internships | revenue, conversion, AOV, ROAS",
    niches: {
      "DTC Growth": "Shopify, Klaviyo, Meta ads | stores he grew | revenue, CAC, ROAS",
      "Marketplaces (Amazon)": "listings, Amazon ads, ranking | marketplace accounts | sales, rank",
      "E-commerce Merchandising": "site merchandising, A/B tests | pages and tests | conversion",
    },
  },
  "Supply Chain & Operations": {
    bar: "Excel, SQL, ERP (SAP), forecasting, lean/Six Sigma | operations or supply chain internships, process improvements with numbers | cost saved, lead time, fill rate, inventory",
    niches: {
      "Demand & Supply Planning": "forecasting, S&OP, Excel | forecasts used | forecast accuracy, stockouts",
      "Logistics & Distribution": "warehousing, transportation, WMS | logistics projects | cost per unit, on-time %",
      "Procurement & Sourcing": "supplier negotiation, RFPs | sourcing work | savings",
      "Manufacturing Operations": "lean, Six Sigma, plant work | plant projects | yield, downtime",
    },
  },
  "consumer:Data & Analytics": {
    bar: "SQL, Python, Excel, Tableau, consumer data (Nielsen, loyalty) | analyses on customers, pricing or stores | sales lift, margin",
    niches: {
      "Customer & Loyalty Analytics": "segmentation, CLV, SQL | customer analyses | retention, CLV",
      "Pricing & Promotions": "elasticity, promo analysis | pricing work | margin, lift",
      "Supply Chain Analytics": "forecasting, inventory models | forecasts used | stockouts, inventory",
    },
  },
  Accounting: {
    bar: "GAAP, Excel, ERP (NetSuite, SAP, QuickBooks), reconciliations, CPA progress | accounting internships, month-end close work | accounts reconciled, close days, errors found",
    niches: {
      "General Ledger & Close": "journal entries, reconciliations | close work | accounts, days to close",
      "Revenue & Billing": "ASC 606, billing systems | revenue work | invoices, accuracy",
      "Payables & Receivables": "AP/AR, collections | processes improved | DSO, invoices",
    },
  },
  "Product Development": {
    bar: "product briefs, vendor and factory work, materials, consumer testing | products he developed or launched | units sold, time to market, cost",
    niches: {
      "Food & Beverage R&D": "formulation, food science, sensory testing | products formulated | launches, cost",
      "Apparel & Footwear": "tech packs, materials, factories | products designed | units, margin",
      "Beauty & Personal Care": "formulation, claims, packaging | launches | units, reviews",
    },
  },
  "Store Operations": {
    bar: "retail operations, scheduling, inventory, team leadership | store or shift lead roles, teams managed | sales, shrink, staff managed, customer scores",
    niches: {
      "Store Management": "P&L, staffing | teams led | sales, team size",
      "District & Field Ops": "multi-store, audits | regions supported | stores, compliance",
      "Retail Leadership Programs": "rotations, management training | programs completed | stores, results",
    },
  },

  // Healthcare & life sciences
  "Research & Development": {
    bar: "lab techniques, experimental design, data analysis (R, Python, GraphPad), GLP | research labs, publications, posters, independent projects | papers, experiments, results",
    niches: {
      "Biotech & Drug Discovery": "cell culture, assays, molecular biology | lab work, publications | assays run, results",
      "Medical Devices": "CAD, prototyping, design controls | devices built or tested | prototypes, tests",
      "Computational Biology": "Python/R, genomics, bioinformatics | analyses or tools | datasets, publications",
      "Clinical Research": "IRB, data collection | studies supported | patients, studies",
    },
  },
  "Clinical Operations": {
    bar: "GCP, clinical trial phases, CTMS, regulatory basics | clinical research coordinator or trial work | trials, sites, patients enrolled",
    niches: {
      "Clinical Research Coordination": "consent, data entry, GCP | coordinator work | patients enrolled",
      "Clinical Trial Management (CRO)": "site management, monitoring | CRO internships | sites, timelines",
      "Clinical Data Management": "EDC, SAS, data cleaning | data work | queries resolved",
    },
  },
  "Regulatory & Quality": {
    bar: "FDA regulations, GMP/GxP, ISO 13485, documentation | QA/QC or regulatory internships, audits, submissions | submissions, audits passed, deviations closed",
    niches: {
      "Regulatory Affairs": "FDA submissions (IND, 510(k)), labeling | submission support | submissions",
      "Quality Assurance": "CAPA, deviations, audits | QA work | CAPAs closed",
      "Quality Control (Lab)": "testing, method validation | lab QC | samples tested",
    },
  },
  "Healthcare Administration": {
    bar: "healthcare operations, EHR (Epic), Excel, process improvement, HIPAA | hospital or clinic roles, admin internships, patient-facing work | patients, wait times, cost saved",
    niches: {
      "Hospital Operations": "throughput, staffing, quality | hospital projects | wait times, capacity",
      "Revenue Cycle": "billing, coding, claims | revenue cycle work | denials, collections",
      "Practice Management": "clinic operations, scheduling | clinic work | patients, no-show rate",
      "Health Policy & Population Health": "policy analysis, public health data | research or programs | population reached",
    },
  },
  "healthcare:Sales": {
    bar: "clinical knowledge, CRM, territory selling, medical terminology | sales internships, B2B or competitive selling, athletics or leadership | quota %, revenue, accounts",
    niches: {
      "Medical Device Sales": "OR protocols, case coverage | device or ride-along exposure | quota %",
      "Pharmaceutical Sales": "HCP detailing, compliance | pharma internships | prescriptions, territory rank",
      "Health Tech / SaaS Sales": "SaaS selling, EHR integrations | SaaS sales roles | pipeline, deals",
    },
  },
  "healthcare:Marketing": {
    bar: "healthcare marketing, compliance (MLR), HCP and patient marketing, analytics | campaigns, launches | reach, scripts, engagement",
    niches: {
      "Pharma Brand Marketing": "launch planning, HCP marketing | brand work | share, scripts",
      "Medtech Marketing": "product launches, clinical evidence | launches | adoption",
      "Health Tech Growth": "digital acquisition, analytics | growth work | signups, CAC",
    },
  },
  "healthcare:Data & Analytics": {
    bar: "SQL, Python/R, SAS, claims and EHR data, statistics | health data projects, research | patients, cost saved, outcomes",
    niches: {
      "Health Economics & Outcomes": "HEOR, real-world evidence, SAS/R | studies | patients, outcomes",
      "Biostatistics": "SAS, R, trial statistics | trial analyses | studies",
      "Healthcare Analytics": "claims data, SQL, Tableau | dashboards and analyses | cost, quality",
    },
  },
  "Medical Affairs": {
    bar: "scientific communication, clinical data, therapeutic expertise (PharmD, PhD, MD) | publications, MSL or medical info work | publications, KOL meetings",
    niches: {
      "Medical Science Liaison": "KOL engagement, data presentation | scientific talks | meetings, territories",
      "Medical Information": "inquiry responses, literature | inquiries handled | response time",
      "Medical Communications": "publications, slide decks | publications | papers, congresses",
    },
  },

  // Industrials & energy
  Engineering: {
    bar: "CAD (SolidWorks), MATLAB, FEA, PLCs, FE exam progress | engineering internships or co-ops, design teams (Formula SAE, robotics), built and tested hardware | parts designed, cost saved, efficiency, safety",
    niches: {
      "Mechanical & Design": "SolidWorks, GD&T, FEA | parts and prototypes | parts, tolerances",
      "Electrical & Controls": "circuits, PLCs, embedded C | systems built | power, uptime",
      "Energy (Oil & Gas, Renewables)": "reservoir, solar/wind, grid basics | field or project work | MW, barrels, cost",
      "Manufacturing & Process": "lean, Six Sigma, process control | plant projects | yield, scrap",
      "Civil & Structural": "AutoCAD, Revit, codes, EIT | site or design work | project size",
      "Aerospace & Defense": "CATIA, systems engineering, clearance eligibility | aerospace projects or teams | tests, flights",
    },
  },
  "Project Management": {
    bar: "scheduling (MS Project, Primavera), budgets, risk, PMP/CAPM | projects he ran on time and budget | project size $, schedule, team size",
    niches: {
      "Construction PM": "Procore, estimating, scheduling | site work | project $, schedule",
      "Energy & Infrastructure PM": "EPC, permitting | infrastructure projects | MW, project $",
      "Manufacturing PM": "new product introduction, stage gates | launches | launches, cost",
    },
  },
  "industrial:Sales": {
    bar: "technical products, CRM, quoting, engineering basics | B2B or technical sales, customer projects | revenue, accounts, quotes won",
    niches: {
      "Technical / Industrial Sales": "spec selling, distributors | technical sales roles | revenue",
      "Energy Trading & Origination": "power and gas markets, contracts | trading or market work | volumes, P&L",
      "Sales Engineering": "applications, quoting | customer solutions | win rate",
    },
  },
  "industrial:Data & Analytics": {
    bar: "SQL, Python, SCADA/sensor data, Power BI, forecasting | analytics on operations or energy data | downtime, yield, cost",
    niches: {
      "Operations Analytics": "plant data, OEE | analyses | downtime, yield",
      "Energy & Commodities Analytics": "price forecasting, market data | forecasts | accuracy",
      "Predictive Maintenance": "sensor data, ML | models | failures avoided",
    },
  },
  "Environmental & Safety": {
    bar: "OSHA, EPA rules, ISO 14001/45001, GIS, audits | EHS internships, audits, certifications (OSHA 30) | incidents cut, audits, permits",
    niches: {
      "EHS / Safety": "OSHA, incident investigation | safety programs | incident rate",
      "Environmental Compliance": "permits, EPA reporting | compliance work | permits, violations",
      "Sustainability & ESG": "carbon accounting, GHG Protocol | sustainability projects | emissions cut",
    },
  },
  Procurement: {
    bar: "sourcing, negotiation, ERP (SAP Ariba), spend analysis | procurement internships, supplier deals | savings, spend managed, suppliers",
    niches: {
      "Strategic Sourcing": "RFPs, negotiation | sourcing events | savings",
      "Category Management": "spend analysis, supplier strategy | categories | spend",
      "Supplier Quality & Development": "audits, supplier scorecards | supplier work | defects, on-time",
    },
  },

  // Real estate
  "Acquisitions & Investments": {
    bar: "Argus, Excel pro formas, cap rates, IRR, underwriting | real estate or finance internships, deals underwritten, real estate club | deal size $, units/SF, IRR",
    niches: {
      "Multifamily": "rent rolls, unit-level underwriting | multifamily deals | units, IRR",
      "Commercial (Office, Industrial, Retail)": "leases, Argus | CRE deals | SF, cap rate",
      "REITs & Real Estate PE": "fund models, public comps | investment work | AUM, deal size",
    },
  },
  Development: {
    bar: "development pro formas, entitlements, construction budgets | development internships, site work | project $, units, schedule",
    niches: {
      "Residential Development": "zoning, unit mix | projects | units, cost",
      "Commercial Development": "leasing-up, tenant work | projects | SF, yield on cost",
      "Affordable Housing": "LIHTC, public financing | projects | units, subsidy",
    },
  },
  "Asset & Property Management": {
    bar: "Yardi/AppFolio, budgets, leasing, tenant relations | property management roles, asset reports | occupancy, NOI, rent growth",
    niches: {
      "Asset Management": "hold/sell analysis, budgets | asset reports | NOI, value",
      "Property Management": "operations, tenants | properties run | occupancy, collections",
      "Portfolio Analytics": "Excel, Yardi data | portfolio reports | properties covered",
    },
  },
  "Brokerage & Leasing": {
    bar: "CoStar, prospecting, market comps, license | brokerage internships, deals or leases closed | deals, SF leased, commissions",
    niches: {
      "Commercial Leasing": "tenant and landlord rep | leases | SF leased",
      "Investment Sales": "BOVs, buyer outreach | deals | deal $",
      "Residential Brokerage": "listings, clients | homes sold | volume $",
    },
  },
  "Lending & Finance": {
    bar: "underwriting, DSCR, LTV, Excel, Argus | debt or lending internships, loans underwritten | loan $, deals",
    niches: {
      "CRE Debt": "bridge, construction loans | loans underwritten | loan $",
      "Agency Lending (Fannie/Freddie)": "multifamily agency programs | loans | loan $",
      "Mortgage & Residential Finance": "origination, credit | loans processed | volume",
    },
  },

  // Media & entertainment
  "Content & Production": {
    bar: "production tools (Premiere, Final Cut, DaVinci), scripting, budgeting | produced work with an audience, production assistant roles, festivals | views, audience, budget, credits",
    niches: {
      "Film & TV Development": "coverage, script analysis | development work | scripts read, projects",
      "Video & Digital Content": "short-form, YouTube, editing | channels or series | views, subscribers",
      "Audio & Podcasts": "audio editing, booking | shows produced | downloads",
      "Journalism & Editorial": "reporting, editing, CMS | published clips | stories, readers",
    },
  },
  "Partnerships & Ad Sales": {
    bar: "media sales, CRM, ad tech basics, pitch decks | ad sales or partnerships roles, sponsorships sold | revenue, deals, partners",
    niches: {
      "Ad Sales": "media planning, programmatic | ads sold | revenue",
      "Brand Partnerships & Sponsorships": "sponsor decks, activation | sponsorships signed | $ raised",
      "Content Licensing & Distribution": "rights, licensing | deals | titles, revenue",
    },
  },
  "Communications & PR": {
    bar: "media relations, press releases, social, Cision/Muck Rack | PR internships, earned coverage, campaigns | placements, reach, share of voice",
    niches: {
      "Corporate Communications": "internal and exec comms | comms written | reach",
      "Entertainment Publicity": "talent and release publicity | campaigns | placements",
      "Agency PR": "client accounts, pitching | coverage earned | placements",
    },
  },
  "Business Development": {
    bar: "deal sourcing, partnerships, market analysis, CRM | partnerships or deals he closed | revenue, partners, deal value",
    niches: {
      "Strategic Partnerships": "partner deals | deals | revenue",
      "Corporate Development": "M&A, market maps | deal work | deal value",
      "Licensing & Distribution": "rights, licensing | licensing deals | revenue",
    },
  },
  "Social Media": {
    bar: "TikTok, Instagram, YouTube, analytics, Canva/Premiere | accounts he grew, brand social roles, creator work | followers, views, engagement rate",
    niches: {
      "Social Strategy": "calendars, analytics | brand accounts | engagement rate",
      "Creator & Influencer Marketing": "creator outreach, briefs | creator campaigns | reach, CPM",
      "Community Management": "moderation, Discord | communities | members, response time",
    },
  },
  "media:Data & Analytics": {
    bar: "SQL, Python, audience data, Tableau | audience or ad analytics | viewers, revenue",
    niches: {
      "Audience Analytics": "ratings, streaming data | analyses | viewers, retention",
      "Ad & Revenue Analytics": "ad data, yield | analyses | revenue",
      "Content Strategy Analytics": "greenlight analytics | analyses | titles",
    },
  },

  // Government & nonprofit
  "Policy & Research": {
    bar: "policy analysis, Stata/R, writing, research methods | think tank or government internships, published briefs, research assistant work | publications, policies affected",
    niches: {
      "Economic Policy": "econometrics, budget analysis | briefs | publications",
      "Health Policy": "health data, policy | research | publications",
      "Legislative & Government Affairs": "bill tracking, hill work | legislative work | bills, meetings",
      "International & Security Policy": "languages, regional expertise, clearance eligibility | research | publications",
    },
  },
  "Program Management": {
    bar: "program design, budgets, M&E, grants | programs he ran, community roles | people served, budget, outcomes",
    niches: {
      "Community Programs": "outreach, partnerships | programs run | people served",
      "International Development": "M&E, languages | field projects | beneficiaries",
      "Education Programs": "curriculum, tutoring | programs | students, outcomes",
    },
  },
  "Fundraising & Development": {
    bar: "donor CRM (Raiser's Edge, Salesforce), grant writing, events | money he raised, campaigns, events run | $ raised, donors, retention",
    niches: {
      "Major Gifts": "donor research, cultivation | donor work | $ raised",
      "Annual Giving & Events": "campaigns, events | events run | $ raised, attendees",
      "Grant Writing": "proposals, foundations | grants | $ won",
    },
  },
  Communications: {
    bar: "writing, social, media relations, design basics | published work, campaigns | reach, engagement, coverage",
    niches: {
      "Public Affairs": "press, government comms | releases | coverage",
      "Digital Communications": "social, email, web | channels run | reach",
      "Advocacy Campaigns": "campaign organizing | campaigns | actions taken",
    },
  },
  "Finance & Accounting": {
    bar: "fund accounting, budgets, grants compliance, Excel, QuickBooks | finance roles, audits | budget $, audits passed",
    niches: {
      "Budget Analysis": "public budgets, forecasting | budget work | $ managed",
      "Nonprofit Accounting": "fund accounting, 990s | accounting work | budget",
      "Grants Finance": "grant compliance, reporting | grants managed | $",
    },
  },
  Operations: {
    bar: "operations, project management, Excel, process improvement | operations roles he ran | cost, time saved, people supported",
    niches: {
      "Nonprofit Operations": "HR, facilities, systems | operations work | staff supported",
      "Government Operations": "procurement, processes | process work | time saved",
      "Volunteer Management": "recruiting, scheduling | volunteers led | volunteers, hours",
    },
  },
  "Data & Evaluation": {
    bar: "M&E, surveys, Stata/R, Excel, Tableau | evaluations, research | programs evaluated, respondents",
    niches: {
      "Program Evaluation": "logic models, impact evaluation | evaluations | programs",
      "Survey Research": "survey design, Qualtrics | surveys | respondents",
      "Public Data Analytics": "open data, GIS | dashboards | users",
    },
  },
  "Grants Management": {
    bar: "grant lifecycle, compliance, budgets, reporting | grants managed or won | $ managed, grants",
    niches: {
      "Grantmaking (Foundations)": "due diligence, reviews | grants reviewed | $ granted",
      "Federal Grants": "Uniform Guidance, Grants.gov | federal grants | $",
      "Grant Writing": "proposals | proposals | $ won",
    },
  },
};

// What a recruiter in each industry adds on top of the job's bar.
const INDUSTRY_BAR: Record<string, string> = {
  finance: "brand-name finance internships and technical rigor; precise numbers",
  consulting: "case and client-facing proof, structured thinking, leadership",
  bigtech: "named tech internships, scale and rigor (users, latency, data size)",
  startups: "shipped end to end, owned outcomes, speed, things built from zero",
  consumer: "consumer and brand sense, sales and margin numbers",
  healthcare: "domain knowledge, regulated-environment experience, credentials",
  industrial: "hands-on technical and safety proof, certifications",
  realestate: "deal and underwriting proof, market knowledge",
  media: "a portfolio and an audience, credits and reach",
  public: "mission fit, research and writing, people served",
};

function entry(industryId: string | undefined, job: string | undefined): Bar | null {
  const j = job?.trim();
  if (!j) return null;
  return NICHES[`${industryId}:${j}`] ?? NICHES[j] ?? null;
}

// Niche pills for a picked job, in order.
export function nichesFor(industryId: string | undefined, job: string | undefined): string[] {
  return Object.keys(entry(industryId, job)?.niches ?? {});
}

// The niche bar for the grading prompts. A typed job gets only the industry line.
export function nicheBlock(industryId: string | undefined, job: string | undefined, niche?: string): string {
  const e = entry(industryId, job);
  const ind = industryId ? INDUSTRY_BAR[industryId] : undefined;
  if (!e && !ind) return "";
  const n = niche?.trim();
  const own = n && e ? e.niches[n] : undefined;
  const lines = ["NICHE BAR (what recruiters for this exact job screen for; tools | proof | numbers):"];
  if (e) lines.push(`- Job: ${e.bar}`);
  if (own) lines.push(`- Niche "${n}" (picked by him): ${own}`);
  else if (n) lines.push(`- Niche "${n}" (typed by him): judge against what recruiters in that niche expect.`);
  else if (e) lines.push(`- No niche picked. Niches in this job: ${Object.keys(e.niches).join("; ")}. Credit proof in any of them.`);
  if (ind) lines.push(`- Industry: ${ind}`);
  return lines.join("\n");
}
