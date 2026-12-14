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
      "TMT Coverage": "SaaS and internet KPIs (ARR, NRR), tech comps | tech deals or stock pitches | deal value, ARR multiples",
      "Healthcare Coverage": "pharma pipelines, rNPV, payer basics | healthcare deals or research | deal value",
      "FIG (Financial Institutions)": "bank and insurer models, book value, regulatory capital | FIG deals | deal value, P/TBV",
      "Industrials Coverage": "cyclical models, aerospace and transport KPIs | industrial deals | deal value",
      "Energy, Power & Infrastructure": "NAV, reserves, project finance | energy deals | deal value, MW",
      "Consumer & Retail Coverage": "brand and retail KPIs, same-store sales | consumer deals | deal value",
      "Sponsors / Financial Sponsors": "LBO, PE relationships | sponsor-backed deals | deal value",
    },
  },
  "Equity Research": {
    bar: "three-statement models, earnings models, valuation, Bloomberg/FactSet, CFA progress | written stock reports or pitches with a call, student fund, research internships | coverage size, call accuracy, report readership",
    niches: {
      "TMT Research": "SaaS metrics, semis cycles, internet KPIs | tech stock reports | ARR, margin calls",
      "Healthcare & Biotech Research": "pipelines, trial readouts, rNPV | biotech reports | catalysts called",
      "Consumer & Retail Research": "same-store sales, channel checks | consumer reports | comps, margins",
      "Industrials & Energy Research": "cycles, commodity decks, NAV | sector reports | commodity calls",
      "Financials Research": "bank and insurance models, NIM, book value | FIG reports | EPS calls",
      "Credit Research": "leverage, covenants, ratings, bond pricing | credit reports | spreads, default calls",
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
  "finance:Operations": {
    bar: "Excel, reconciliations, trade life cycle, controls, process improvement | operations internships, processes he fixed or automated | trades or accounts handled, error rates, hours saved",
    niches: {
      "Trade Support & Middle Office": "trade capture, confirmations, settlements, breaks | trade support | trades, breaks resolved",
      "Fund Accounting & Administration": "NAV calculation, reconciliations, investor reporting | fund admin work | funds, NAV accuracy",
      "Client Onboarding & KYC Ops": "KYC, account opening, CRM | onboarding work | accounts opened, turnaround",
      "Treasury & Payments Operations": "wires, cash positioning, SWIFT | payments ops | volume, errors",
      "Loan Operations": "loan servicing, closings, LoanIQ | loan ops | loans serviced",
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
  "Economic Consulting": {
    bar: "econometrics, Stata/R/Python, Excel, economics coursework (IO, labor, metrics) | research assistant or economics internships, data projects, honors thesis | data size, cases supported",
    niches: {
      "Antitrust & Competition": "merger simulation, market definition, IO | merger or antitrust cases | cases, data sets",
      "Litigation & Damages": "damages models, regression | litigation support | claims sized",
      "Labor & Employment Economics": "wage-and-hour analysis, discrimination statistics | labor cases | employees analyzed",
      "Regulatory & Policy Economics": "cost-benefit, energy and telecom regulation | regulatory filings | proceedings supported",
      "Transfer Pricing": "benchmarking, OECD guidelines | TP studies | entities covered",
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
  "consulting:HR": {
    bar: "HRIS (Workday), recruiting, people analytics, SHRM | HR internships, recruiting or onboarding owned | hires, time to fill, retention",
    niches: {
      "Human Capital Consulting": "org design, change management, workforce analytics | HR projects for clients | employees covered",
      "Talent Acquisition": "sourcing, ATS, interviewing | hires made | roles filled, time to fill",
      "People Analytics": "SQL, Excel, surveys | analyses that changed HR policy | employees, attrition",
      "Org Design & Change Management": "org charts, spans and layers, change plans, Prosci | reorgs or change programs supported | employees affected, adoption",
      "Total Rewards & Compensation Consulting": "pay benchmarking, salary surveys (Radford, Mercer), Excel | comp studies | roles priced, pay gaps closed",
      "HR Technology (Workday, SuccessFactors)": "Workday or SuccessFactors config, data migration | HRIS implementations | modules, users live",
      "Executive Search": "candidate research, market maps, interviewing | searches supported | searches filled, slate size",
      "Campus & Early-Career Recruiting": "career fairs, Handshake, intern programs | campus programs run | schools, intern hires, return-offer rate",
      "Experienced Hire Recruiting": "full-cycle recruiting, ATS | lateral hires closed | hires, time to fill",
    },
  },
  HR: {
    bar: "ATS (Greenhouse, Lever, Workday), LinkedIn Recruiter, Boolean sourcing, interviewing, HRIS, employment law basics, SHRM/PHR | recruiting or HR roles, hires he owned end to end, programs he ran (campus, onboarding, L&D) | hires made, time to fill, offer-accept rate, pipeline of candidates, retention",
    niches: {
      "Technical Recruiting": "engineering hiring, technical screens, LinkedIn Recruiter, Boolean | engineering reqs filled | hires, time to fill, offer-accept rate",
      "Sourcing": "Boolean and X-ray search, SeekOut/hireEZ, outreach sequences | pipelines built for hard roles | candidates sourced, response rate, hires from sourced",
      "Campus & Early-Career Recruiting": "career fairs, Handshake, intern programs | university programs run | schools covered, intern hires, return-offer rate",
      "Full-Cycle Corporate Recruiting": "intake, sourcing, screening, closing | reqs owned end to end | hires, time to fill, hiring-manager satisfaction",
      "Agency & Staffing Recruiting": "business development, Bullhorn, placements, fee models | placements on commission | placements, fees billed, fill rate",
      "HR Business Partner": "employee relations, performance cycles, org planning | teams he partnered with | employees supported, attrition, engagement",
      "People Operations & HRIS": "Workday/BambooHR/Rippling, onboarding, payroll basics | HR systems or processes run | employees on system, onboarding time",
      "Compensation & Benefits": "pay bands, benchmarking (Radford, Pave), benefits enrollment | comp cycles run | roles leveled, cost saved",
      "Learning & Development": "training design, LMS, manager programs | programs delivered | learners, completion, ratings",
      "People Analytics": "SQL, Excel, Visier, surveys | analyses that changed people decisions | employees covered, attrition explained",
    },
  },
  "Research (AI, UX, Market)": {
    bar: "research methods, statistics, Python/R or survey and interview tools, writing | publications, studies that changed a product, research internships or labs | papers, participants, decisions changed, model results",
    niches: {
      "AI / ML Research": "PyTorch, JAX, experiments, papers | first-author papers, NeurIPS/ICML/ACL, open models | benchmark results, citations",
      "Applied Science": "ML modeling, A/B tests, production models | models shipped to users | lift, latency, users",
      "UX Research (Qualitative)": "interviews, usability tests, synthesis, Dovetail | studies that changed a product | participants, decisions changed",
      "Quantitative UX Research": "surveys, logs analysis, SQL, R | survey and metrics studies | sample sizes, effect sizes",
      "Market & Competitive Research": "market sizing, competitive analysis, Gartner/CB Insights | reports leaders used | markets sized, decisions",
      "Economics & Policy Research": "causal inference, Stata/R, marketplace economics | econ papers or pricing studies | effect sizes, $ impact",
    },
  },
  "Legal & Compliance": {
    bar: "contracts, legal research (Westlaw, Lexis), regulation, attention to detail | paralegal or legal internships, law school or LSAT progress, compliance reviews | contracts reviewed, matters supported, issues found",
    niches: {
      "Commercial Contracts": "NDAs, MSAs, redlining, CLM (Ironclad) | contracts negotiated | contracts closed, turnaround time",
      "Privacy & Data Protection": "GDPR, CCPA, DPIAs, CIPP | privacy programs or reviews | assessments, requests handled",
      "Regulatory Compliance": "policies, monitoring, regulator rules | compliance reviews | findings, remediations",
      "Paralegal & Legal Operations": "e-discovery, docketing, matter management | matters supported | matters, hours saved",
      "Intellectual Property": "patents, trademarks, prior-art search | filings supported | filings, marks cleared",
      "Employment Law & Policy": "employment law, investigations, handbooks | HR legal matters | cases, policies written",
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
      "Web Performance": "Core Web Vitals, bundling | perf work | LCP, load time",
      "Frontend Infrastructure": "build tools, monorepos, CI | tooling others use | build time",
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
      "Embedded & Systems": "C/C++, RTOS, Linux | firmware shipped | devices, latency",
      "Game & Graphics": "C++, Unity/Unreal, shaders | games shipped | players, FPS",
    },
  },
  "Data Science & Analytics": {
    bar: "Python, SQL, statistics, ML (scikit-learn), experimentation, visualization | data internships, research, Kaggle or projects on real data, analyses that changed decisions | accuracy, lift, revenue or users affected",
    niches: {
      "Product Analytics": "SQL, A/B testing, funnels, metrics design | experiments run, dashboards | lift, users",
      "Machine Learning": "Python, PyTorch/TensorFlow, model deployment | models shipped or published | accuracy, latency",
      "Data Engineering": "Spark, Airflow, dbt, warehouses | pipelines in production | data volume, reliability",
      "Research Science": "publications, statistics, causal inference | papers, labs | citations, results",
      "Analytics Engineering": "dbt, SQL, Snowflake | models in production | tables, freshness",
      "Marketing & Growth Analytics": "attribution, LTV/CAC | growth analyses | CAC, LTV",
      "Risk & Fraud Analytics": "fraud models, rules | fraud work | losses prevented",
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
      "Fintech PM": "payments, compliance, risk | fintech features shipped | volume, fraud rate",
      "Developer Tools PM": "SDKs, docs, CLI | dev tools shipped | developers, activation",
    },
  },
  Design: {
    bar: "Figma, user research, prototyping, a portfolio with case studies | design internships, shipped work with users, process shown (research to result) | users, conversion or usability improvements",
    niches: {
      "Product / UX Design": "user flows, research, usability tests | shipped product case studies | task success, conversion",
      "UI & Visual Design": "visual systems, typography, design systems | polished interface work | adoption",
      "UX Research": "interviews, surveys, synthesis | studies that changed a product | participants, decisions",
      "Brand & Marketing Design": "Adobe, brand systems, motion | campaigns and brand work | reach, engagement",
      "Interaction & Motion Design": "prototyping, After Effects, Principle | interaction work | adoption",
      "Design Engineering": "React, CSS, prototyping in code | coded prototypes | components shipped",
    },
  },
  "GTM (Sales, Partnerships, Success)": {
    bar: "CRM (Salesforce, HubSpot), prospecting, discovery, negotiation | quota-carrying or sales internships, deals closed, partnerships signed, customer accounts owned | quota attainment, pipeline $, deals, retention",
    niches: {
      "SDR / BDR": "cold outreach, sequencing tools (Outreach, Apollo) | meetings booked | meetings, pipeline $",
      "Partnerships & BD": "partner deals, co-marketing | partnerships signed | partners, revenue sourced",
      "Customer Success": "onboarding, renewals, health scores | accounts managed | retention, NRR, NPS",
      "Solutions Engineering": "demos, technical scoping, APIs | technical sales support | deals supported, win rate",
      "SMB Account Executive": "high-volume demos, short cycles | SMB deals closed | deals per month, quota %",
      "Mid-Market Account Executive": "multi-stakeholder deals, MEDDICC | mid-market deals | ACV, quota %",
      "Enterprise Account Executive": "long cycles, procurement, MEDDICC | enterprise deals | ACV, quota %",
      "Account Management & Expansion": "upsell, renewals | accounts grown | NRR, expansion $",
      "Channel & Alliances": "resellers, marketplaces (AWS) | partner-sourced deals | partner revenue",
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
      "Brand Marketing": "brand strategy, creative briefs | brand campaigns | awareness, lift",
      "Social & Community": "social channels, community | audiences grown | followers, engagement",
      "Marketing Analytics & Ops": "HubSpot/Marketo, attribution, SQL | marketing systems | pipeline sourced",
    },
  },
  "Operations & Strategy": {
    bar: "Excel/SQL, process design, project management, financial models | bizops or consulting-style projects, things he ran end to end | cost saved, time saved, revenue affected",
    niches: {
      "BizOps & Strategy": "analysis for leadership, planning | strategy projects | decisions, revenue",
      "Chief of Staff": "cross-functional projects, exec communication | initiatives run for leaders | initiatives shipped",
      "Revenue Operations": "Salesforce, pipeline analytics, forecasting | sales ops tools | forecast accuracy",
      "Supply & Marketplace Ops": "supply/demand balancing, SQL | marketplace or logistics ops | fill rate, cost",
      "Corporate Development": "M&A screening, models | deals evaluated | deals, value",
      "Trust & Safety": "policy, investigations | queues or policies owned | cases, response time",
      "Customer Support Ops": "Zendesk, QA, workforce planning | support ops | CSAT, handle time",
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
  "Research & Insights": {
    bar: "survey design (Qualtrics), focus groups, Nielsen/Circana, segmentation, SPSS/R or Excel | insight studies that changed a launch or campaign | respondents, studies, decisions changed",
    niches: {
      "Consumer Insights": "segmentation, U&A studies, personas | studies brands acted on | launches informed",
      "Quantitative Survey Research": "Qualtrics, conjoint, MaxDiff, weighting | surveys fielded | sample sizes, effect sizes",
      "Qualitative Research": "focus groups, in-home interviews, ethnography | qual studies run | participants, themes acted on",
      "Shopper & Retail Insights": "Circana/Nielsen POS, shopper journeys | shopper studies | share, basket size",
      "Brand Tracking & Measurement": "brand lift, awareness and NPS tracking | trackers run | lift, awareness",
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
  "Public Health": {
    bar: "epidemiology, biostatistics, SAS/R/Stata, program evaluation, MPH progress | public health internships, health department or NGO work, research | population reached, cases tracked, outcomes changed",
    niches: {
      "Epidemiology & Surveillance": "outbreak investigation, surveillance data, R/SAS | surveillance or outbreak work | cases tracked",
      "Health Program Management": "program planning, grants, community partners | programs run | people served",
      "Health Education & Promotion": "curriculum, outreach, CHES | campaigns run | people reached, behavior change",
      "Global Health": "LMIC programs, M&E, DHIS2 | global health projects | people reached",
      "Environmental & Occupational Health": "exposure assessment, inspections | EH work | sites, exposures",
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
  "industrial:Research & Development": {
    bar: "lab methods, CAD/simulation, DOE, Python/MATLAB | research labs, prototypes, patents, papers | prototypes built, performance gains, patents",
    niches: {
      "Materials & Chemistry": "characterization (SEM, XRD), synthesis | lab research | materials developed",
      "Batteries & Energy Storage": "cell testing, electrochemistry | battery projects | capacity, cycle life",
      "Robotics & Automation": "ROS, controls, embedded | robots or automation built | uptime, speed",
      "Semiconductors & Process": "fab process, lithography, yield | semiconductor work | yield gains",
      "Product R&D & Prototyping": "rapid prototyping, testing, DFM | prototypes shipped | prototypes, test results",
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
  "Construction Management": {
    bar: "Procore, scheduling (Primavera P6, MS Project), estimating, OSHA 30, plans and specs | construction internships, jobs he worked on site | project $, square feet, schedule and budget results",
    niches: {
      "Project Engineering": "RFIs, submittals, Procore | project engineering roles | RFIs, project $",
      "Estimating & Preconstruction": "takeoffs, bids, Bluebeam | bids prepared | bid $, win rate",
      "Field & Superintendent Track": "site supervision, safety, subs | field roles | crew size, days lost",
      "Owner's Representative": "budget and schedule oversight | owner-side projects | projects, $ managed",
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
  "Research & Market Analysis": {
    bar: "CoStar, Argus, GIS, Excel, market reports | market studies or research internships | markets covered, reports published",
    niches: {
      "CRE Market Research": "CoStar, rent and vacancy trends | market reports | markets, reports",
      "Investment Research & Underwriting Support": "comps, submarket analysis | research for deals | deals supported",
      "Appraisal & Valuation": "income approach, appraisal reports | appraisals | properties valued",
      "Data & GIS Analytics": "ArcGIS, Python, location data | GIS projects | sites analyzed",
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
  "media:Research & Insights": {
    bar: "Nielsen, Comscore, surveys, audience segmentation, Excel/SQL | audience studies that changed programming or ad sales | audience size, studies, ratings moved",
    niches: {
      "Audience Research": "ratings, panels, audience segments | audience reports | reach, ratings",
      "Content Testing": "screenings, pilot testing, trailer tests | tests run | titles tested",
      "Ad Effectiveness Research": "brand lift, attribution studies | ad studies | lift, advertisers served",
      "Streaming & Digital Insights": "engagement data, churn drivers | digital studies | subscribers, churn",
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
  "Teaching (K-12)": {
    bar: "lesson planning, classroom management, state certification, differentiated instruction | student teaching, tutoring, camps, coaching | students taught, test score or growth gains, grade levels",
    niches: {
      "Elementary Education": "literacy, early math, classroom management | student teaching in K-5 | students, reading growth",
      "Middle & High School Math": "Algebra-Calculus, AP prep | math classes taught | pass rates, AP scores",
      "High School Science": "labs, NGSS, AP Bio/Chem/Physics | science classes | lab programs, AP scores",
      "English & Humanities": "writing instruction, AP Lit/History | English or history classes | writing growth",
      "Special Education": "IEPs, inclusion, behavior plans | SPED placements | students on IEPs, goals met",
      "ESL & Bilingual": "ELL strategies, WIDA, second language | ELL teaching | ELL growth",
      "Teaching Fellowships (TFA, City Fellows)": "leadership, high-need schools | fellowship-style roles | students, growth",
      "Private & Independent Schools": "subject depth, coaching, advising | prep school roles | sections, activities led",
    },
  },
  "Faculty & Lecturing": {
    bar: "PhD or terminal degree, publications, teaching record, grants | courses taught, papers, conference talks, teaching evaluations | publications, citations, courses, eval scores",
    niches: {
      "Tenure-Track (Research University)": "research agenda, grants (NSF, NIH) | first-author papers, job talk | papers, grant $",
      "Teaching-Focused & Lecturer": "course design, pedagogy | courses taught, evals | sections, eval scores",
      "Community College": "intro courses, diverse learners | CC or adjunct teaching | sections, pass rates",
      "Business School Faculty": "case teaching, industry research | MBA teaching, papers | papers, evals",
      "Postdoc to Faculty": "postdoc research, independent agenda | postdoc output | papers, grants",
      "Adjunct & Clinical Faculty": "practitioner expertise, teaching | adjunct courses | courses taught",
    },
  },
  "Academic Research": {
    bar: "research methods, R/Python/Stata, lab techniques, writing, IRB | research assistant roles, honors thesis, posters, papers | papers, posters, datasets, experiments run",
    niches: {
      "STEM Lab Research Assistant": "wet lab or computational methods | lab RA roles | experiments, papers",
      "Social Science RA": "Stata/R, surveys, field work | RA roles | datasets, papers",
      "Economics Pre-Doc": "Stata/Python, econometrics, math | pre-doc or RA work | projects, code",
      "Lab Manager & Research Coordinator": "IRB, protocols, budgets | lab operations | studies run, participants",
      "PhD Applicant": "research fit, letters, writing sample | research experience | papers, posters",
      "Postdoctoral Research": "independent projects, grants | postdoc output | papers, grants",
    },
  },
  "Admissions & Enrollment": {
    bar: "CRM (Slate), interviewing, travel recruiting, data on yield | admissions or tour guide roles, outreach programs | applications read, yield, events run",
    niches: {
      "Undergraduate Admissions": "application reading, travel, Slate | admissions roles | files read, yield",
      "Graduate & Professional Admissions": "MBA, law, med admissions | grad admissions work | applicants, class size",
      "Financial Aid": "FAFSA, aid packaging, compliance | aid office work | students packaged",
      "Enrollment Marketing & CRM": "Slate, email campaigns, funnel data | enrollment campaigns | inquiries, conversion",
      "Private School Admissions": "family interviews, open houses | independent school admissions | yield, enrollments",
    },
  },
  "Student Affairs & Advising": {
    bar: "advising, student development theory, program planning, FERPA | RA, orientation leader, peer advisor, student government | students served, programs run, retention",
    niches: {
      "Academic Advising": "degree audits, advising tech (EAB) | advising roles | students advised, retention",
      "Residence Life": "RA supervision, crisis response | RA or hall director roles | residents, incidents",
      "Student Activities & Orientation": "events, clubs, orientation | programs run | attendance, groups",
      "Accessibility Services": "accommodations, ADA | disability services work | students served",
      "International Student Services": "visas (F-1, OPT), programming | ISS work | students served",
    },
  },
  "Career Services": {
    bar: "career coaching, Handshake, employer outreach, resume reviews | peer career advisor, recruiting or coaching roles | students coached, employers brought in, placement rate",
    niches: {
      "Career Coaching": "coaching, resume and interview prep | students coached | appointments, placements",
      "Employer Relations": "employer outreach, career fairs | employers engaged | employers, postings",
      "MBA & Graduate Career Management": "industry coaching, recruiting cycles | grad career roles | placement rate, salary",
      "Internship Programs": "internship design, partnerships | programs run | interns placed",
    },
  },
  "Instructional Design": {
    bar: "ADDIE, Articulate Storyline/Rise, LMS (Canvas, Moodle), video tools | courses or modules built, a portfolio | courses built, learners, completion and ratings",
    niches: {
      "Higher Ed Online Learning": "Canvas, online course design | online courses built | courses, students",
      "Corporate L&D": "Storyline, Workday Learning | trainings built | learners, completion",
      "K-12 Curriculum": "standards alignment, unit plans | curriculum written | units, schools",
      "EdTech Content": "content design for apps | content shipped | learners, engagement",
      "Learning Experience Design": "UX for learning, prototyping | LXD projects | completion, ratings",
    },
  },
  "Education Administration": {
    bar: "budgets, scheduling, data systems (PowerSchool, Banner), policy | school or university office roles, projects he ran | students or staff served, budget, outcomes",
    niches: {
      "K-12 School Leadership": "instructional leadership, teacher coaching | leadership roles | teachers, student growth",
      "District Operations": "scheduling, transportation, budgets | district office work | schools, $",
      "Higher Ed Administration": "registrar, provost office, Banner | university office work | students, processes",
      "Education Data & Assessment": "assessment data, SQL/Excel | data roles | schools, reports",
      "Education Policy": "policy research, state education rules | policy work | policies, reports",
    },
  },
  "Tutoring & Test Prep": {
    bar: "subject mastery, top test scores, lesson plans | tutoring hours, students, score gains | students, hours, score gains",
    niches: {
      "SAT & ACT Prep": "SAT/ACT strategy | students prepped | point gains",
      "Graduate Test Prep (GMAT, GRE, LSAT, MCAT)": "test strategy, own top score | students | point gains",
      "Subject Tutoring": "math, science, writing | tutoring | students, grade gains",
      "College Admissions Counseling": "essays, school lists | students advised | admits",
      "Learning Centers & Peer Tutoring": "peer tutoring, writing center | sessions run | sessions, students",
    },
  },
  "Fundraising & Advancement": {
    bar: "CRM (Raiser's Edge, Salesforce), donor research, events, writing | phonathon, development or alumni relations roles | $ raised, donors, gifts, events",
    niches: {
      "Major Gifts": "donor cultivation, proposals | major gift work | $ raised, gifts closed",
      "Annual Fund": "appeals, phonathon, giving days | annual giving | donors, participation",
      "Alumni Relations": "alumni events, volunteers | alumni programs | attendance, engagement",
      "Corporate & Foundation Relations": "grant proposals, partnerships | proposals | $ won",
      "Prospect Research & Advancement Services": "wealth screening, gift processing | research work | prospects rated",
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
  education: "teaching or research record, credentials (certification, degrees), students served",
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
