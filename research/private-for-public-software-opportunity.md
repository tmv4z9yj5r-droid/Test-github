# Private-for-Public Software: Post-DOGE Rebuild Opportunity Research

*Research compiled August 2026. Sources are linked inline; facts reflect reporting available as of early August 2026.*

---

## 1. Executive summary

Your core thesis — "programs cut in 2025 will be resurrected, and the rebuild is a selling opportunity" — is **partially correct, but the shape of the opportunity is different than you may expect**:

1. **Restoration is already happening, faster than expected, through two channels**: federal courts (which have ordered mass reinstatement of terminated grants at NEH, NIH, USDA, AmeriCorps, and others) and Congress (the FY2026 Consolidated Appropriations Act, signed Feb 3, 2026, fully restored NIH/CDC funding and *legally mandated* staffing levels and prompt grant payments).
2. **But court-ordered reinstatements come with no new money and no new software budgets.** The NEH is processing 1,400+ reinstatements with manual PDF forms "over several months." The rebuild pain is real, but the reinstated programs themselves are not (yet) buyers.
3. **USAID as an agency is not coming back in its old form** — it was formally dissolved into the State Department. However, Congress appropriated **$50B for foreign aid in FY2026** (far above what the administration wanted), and the State Department is drowning: it absorbed $51.5B in obligated awards with 838 new hires, a third of receiving offices had zero aid experience, and its AI-driven transition data tool was "beset by data problems" (State OIG, July 2026). *That* is a software gap today, and if a future administration rebuilds a standalone aid agency, it will need an entirely new systems stack — the old one was dismantled.
4. **The biggest near-term dollars are actually at the state level and in grants infrastructure**, not in resurrected federal programs: the $50B Rural Health Transformation Program has all 50 states issuing health-tech RFPs from Q3 2026 through Q1 2027, H.R.1's Medicaid/SNAP work requirements are forcing states to modernize eligibility systems now, and GSA/HHS launched a dedicated grants-management procurement marketplace (SIN 518210GM) in June 2026 covering ~$1.2T in annual federal awards — open to state/local buyers via cooperative purchasing.
5. **Two structural changes in 2026 made federal sales dramatically easier for startups**: FedRAMP 20x (finalized June 2026) lets cloud vendors get certified *without a federal agency sponsor* for the first time, and GSA's OneGov consolidated buying (120+ AI orders, 3.4M federal employees covered) shows this administration actively wants to buy modern commercial software.
6. **Timing**: midterms are in November 2026 (Republicans widely expected to lose House seats), FY2027 funding is on a continuing resolution through Dec 11, 2026, and the presidential election is in 2028. Federal sales cycles run 18–24 months. **A startup that starts building compliance posture and past performance now — via state contracts and subcontracts — will be on the right contract vehicles exactly when restoration budgets arrive (FY2027–FY2029).**

---

## 2. What actually happened (timeline recap)

| Date | Event |
|---|---|
| Jan 20, 2025 | DOGE established by executive order; USDS renamed U.S. DOGE Service |
| Feb–Apr 2025 | USAID dismantled; CFPB stop-work and ~86% RIF attempt (halted in court); 18F "deleted"; ~1,400 NEH grants, ~1,031 AmeriCorps grants, hundreds of NIH/USDA/IMLS grants terminated, largely via AI/keyword review |
| Mar–Jun 2025 | Courts begin blocking: Maryland district court finds USAID shutdown unconstitutional; AmeriCorps grants ordered restored in 24 states + DC (June 5, 2025) |
| Jul 2025 | "One Big Beautiful Bill" (H.R.1/OBBBA): halves CFPB funding cap, cuts ~$137B rural Medicaid over a decade, creates the $50B Rural Health Transformation Program, kills Direct File but funds a $15M Treasury task force on free-filing alternatives (§70607) |
| Fall 2025 | Record 43-day government shutdown; IRS confirms Direct File dead for 2026; USAID formally folded into State |
| Feb 3, 2026 | **FY2026 Consolidated Appropriations Act**: NIH $47.2B (+$400M), CDC $9.2B, restructuring blocked, staffing mandated; separate $50B foreign aid appropriation |
| May 7, 2026 | *Authors Guild v. NEH*: all 1,400+ NEH grant terminations ruled unconstitutional; reinstatement ordered |
| Jun 2026 | FedRAMP Consolidated Rules 2026 (CR26) finalized — no-sponsor certification path opens; GSA/HHS launch grants-management SIN 518210GM; USDA reinstates $127M in grants (June 30 injunction) |
| Jul 4, 2026 | DOGE formally shuts down (~272,000 federal employees departed government since Jan 2025; ~140,000 via deferred resignation) |
| Aug 2026 | Congress passes CR through Dec 11, 2026 to avoid pre-midterm shutdown; Senate CR temporarily blocks administration rule politicizing grant awards |
| Nov 2026 | Midterm elections — Republicans widely expected to lose seats; House Democrats already previewing oversight agendas (e.g., CFPB) |

Key sources: [The Hill on DOGE shutdown](https://thehill.com/homenews/administration/5955468-doge-shuts-down-operations/), [NPR on FY2026 HHS appropriations](https://www.npr.org/2026/02/04/nx-s1-5699465/congress-fully-funds-health-agencies-restoring-rfk-jr-s-cuts), [NPR on the $50B foreign aid bill](https://www.npr.org/2026/02/06/nx-s1-5702252/foreign-aid-trump-cuts), [Feldesman on the NEH reinstatement order](https://www.feldesman.com/federal-court-orders-reinstatement-of-more-than-1400-neh-grants-terminated-through-ai-assisted-review/), [Roll Call on the Dec 11 CR](https://rollcall.com/2026/08/02/senates-funding-patch-adds-trump-requests-but-blocks-grant-rule/).

---

## 3. Candidate programs/markets, ranked

Ranked by a combination of: likelihood of restoration/growth, size of software need, and accessibility to a startup.

### Tier 1 — Buying now or opening RFPs within ~6 months

**3.1 Grants management infrastructure (government-wide)**
- **Why**: This is the connective tissue of everything DOGE broke and everything courts/Congress are restoring. ~$1.2T flows through ~2,000 federal grant programs and ~800,000 transactions/year. The termination→litigation→reinstatement cycle exposed how manual the whole apparatus is (NEH is processing 1,400 reinstatements by PDF form, "several months" of processing). Congress is now writing *reporting and transparency mandates into law* (FY2026 approps requires prompt grant payments and notification before changes; Sen. Shaheen is demanding monthly closeout reporting from State), which agencies cannot meet with current systems.
- **The vehicle already exists**: [SIN 518210GM](https://www.gsa.gov/buy-through-us/purchasing-programs/multiple-award-schedule/vendor-guidance-selecting-special-item-number-518210gm-subgroups) (launched June 8, 2026) is a dedicated GSA Schedule lane for grants tech — core award management, subrecipient monitoring, single audit, NOFO simplification, analytics — with **cooperative purchasing open to state/local/tribal governments**.
- **Software wedges**: grant reinstatement/closeout workflow automation; subrecipient risk monitoring; congressional reporting/transparency dashboards; audit-trail tooling for termination/reinstatement decisions (a new compliance category that literally did not exist before 2025); AI-assisted NOFO drafting and application triage (done defensibly, unlike DOGE's ChatGPT keyword purge, which a federal judge called "a textbook example of unconstitutional viewpoint discrimination").
- **Competition**: REI Systems (GovGrants), Euna (ex-eCivis), Tyler, OpenGov, Fluxx; Nava PBC holds the HHS "Simpler Grants Management" prime ($36M ceiling, through 2028) replacing GrantSolutions.gov. Crowded at the core-system level; thin at the reinstatement/closeout/oversight-reporting layer.

**3.2 State health & benefits systems (the counter-cyclical play)**
- **Why**: Federal cuts *create* state software demand. H.R.1's Medicaid/SNAP work requirements and error-rate penalties force every state to upgrade eligibility and data-sharing systems (Minnesota just approved a [$90M human-services IT modernization](https://statescoop.com/minnesota-invests-90m-in-human-services-it-modernization-amid-looming-snap-medicaid-changes/); Michigan is budgeting for cross-agency data sharing).
- **The $50B Rural Health Transformation Program**: all 50 states received first-year awards ($147M–$281M each, awarded Dec 2025) with heavy mandated tech spending — EHR upgrades, telehealth, remote monitoring, cybersecurity, data platforms. **Procurement windows open Q3 2026 (TX, FL, OK, AR, MS) through Q1 2027 (CA, NY, PA)** — i.e., RFPs are dropping now. See [KFF Health News](https://kffhealthnews.org/rural-health/rural-health-transformation-program-cms-state-contractors-ehr-patients/) and the [Bipartisan Policy Center report](https://bipartisanpolicy.org/report/federal-policy-priorities-to-strengthen-rural-health-and-maximize-rural-health-transformation-program-investments/).
- **Why it fits a startup**: state sales cycles are 3–9 months vs 18–24 federal; no FedRAMP required (though StateRAMP helps); wins build the past-performance record you need for federal bids later.

**3.3 Public health data infrastructure (CDC + states)**
- **Why**: FY2026 approps funded CDC's Data Modernization Initiative at **$185M (+$10M over FY2025)** and required HHS to maintain staffing for CDC programs the administration tried to eliminate. States are simultaneously rebuilding surveillance capacity hollowed out by the 2025 workforce exodus. Congress explicitly rejected eliminating CDC centers — this is one of the clearest "restored against the administration's wishes" programs.
- **Software wedges**: disease surveillance data pipelines, lab interoperability, state↔CDC reporting, public health department case management. Buyers exist at both the federal (CDC) and 50-state level.

### Tier 2 — Restoration underway; procurement likely FY2027–FY2028

**3.4 Foreign assistance systems (State Dept "F" bureau — the USAID successor)**
- **Current state**: USAID is gone; State manages the surviving "Green List" of 1,504 awards ($51.5B obligated) plus a ~$19B closeout of ~5,600 terminated awards. The [State OIG found](https://sa.marketscreener.com/news/watchdog-finds-staffing-guidance-gaps-in-transfer-of-usaid-programs-ce7f51dcd08ff125) staffing shortages, IT issues, delayed guidance, and a failed AI data-management tool. Congress appropriated $50B for FY2026 foreign aid and is demanding award-level transparency the department cannot currently produce.
- **Near-term wedges** (sellable to *this* administration): award closeout automation, settlements tracking, congressional-reporting tooling, monitoring & evaluation (M&E) platforms for the new bilateral-deal "America First Global Health Strategy" model.
- **Long-term thesis (your USAID bet)**: if a 2029 administration rebuilds a standalone aid agency, it starts from zero systems — the old ones were literally decommissioned. Whoever has FedRAMP-certified aid/award-management software and State Department past performance in 2028 wins that rebuild. This is the strongest version of your original intuition, but it pays out in 2029+, so it should be the *direction*, not the first revenue.
- **Also note**: implementing partners (NGOs, contractors like Chemonics, DAI) are themselves rebuilding and need award/compliance software — a private-sector beachhead adjacent to the government market.

**3.5 Free tax filing (Direct File 2.0)**
- **Current state**: Direct File is dead ([IRS confirmation, Nov 2025](https://federalnewsnetwork.com/it-modernization/2025/11/irs-direct-file-will-not-be-available-in-2026-agency-tells-states/)), but its **source code is open on GitHub**, OBBBA §70607 funds a Treasury task force to design free-filing options covering up to **70% of taxpayers**, and senators are actively investigating the path forward. A *public-private* model is explicitly on the table — which is a direct commercial opening that didn't exist when Direct File was government-built.
- **Wedges**: bid to operate/host a public-private free-file service; state direct-file tools (25 states had integrations; Code for America's FileYourStateTaxes proved the model); white-label filing infrastructure for states. 98% user satisfaction on the old product means demand is proven.
- **Risk**: Intuit/H&R Block lobbying killed it once; this is a politically contested market.

**3.6 AmeriCorps / national service**
- **Current state**: courts ordered grants and NCCC members restored in 24 states + DC; the agency was cut from ~700 staff to 116 and is functioning under court order with FY2025 funds fully obligated. A change in Congress/administration very likely rebuilds it (national service has bipartisan history).
- **Wedges**: member lifecycle management (recruiting, placement, living-allowance payments, education awards), grantee/subgrantee management for state service commissions. Small agency, dated systems, little vendor attention — a classic underserved niche, but small TAM (~$1B agency).

### Tier 3 — Watch list (restoration plausible, software spend further out)

- **NIH/NSF grant operations**: funding restored, ~900 NIH grants reinstated by court order, and approps language now *requires* prompt payment and grant-change notifications — but eRA Commons/era modernization will flow through big incumbents. Sell picks-and-shovels to *grantee institutions* (universities' research administration offices) instead.
- **CFPB**: courts blocked full dismantlement; funding capped at $446M; a GOP director nominee (Brian Johnson) is pending. If Democrats retake the House in Nov 2026 and the presidency in 2028, expect aggressive rebuild — complaint-handling, supervision tech, examination workflow. 2029+ opportunity.
- **NEH/NEA/IMLS/humanities agencies**: grants reinstated by court, but tiny budgets; useful as *design partners* for reinstatement-workflow software rather than as revenue.
- **Education research (IES) / Dept of Education data**: contested; if ED functions migrate to states, that's another state-level systems opportunity (student data, loan servicing oversight).
- **Federal workforce re-hiring infrastructure**: ~272,000 employees left government. Any rebuild wave means mass hiring against USAJobs/OPM systems that are notoriously slow, plus catastrophic institutional-knowledge loss. HR tech, onboarding, and knowledge-management for agencies is a sleeper category for FY2027–FY2029.

---

## 4. How to sell software to these agencies (the playbook)

### 4.1 Table stakes (do these in the first 90 days)
1. **Register on [SAM.gov](https://sam.gov)** → get UEI + CAGE code. Free, ~4 weeks. Without it you don't exist to contracting officers.
2. **Pick NAICS codes**: 511210 (software publishers/SaaS), 541511/541512 (custom programming / systems design). Write a 1-page capability statement.
3. **Check set-aside eligibility**: SBA 8(a), WOSB, SDVOSB, HUBZone. Set-asides dramatically cut competition on small contracts.
4. **Set up saved searches** on SAM.gov for your keywords (e.g., "grants management," "award closeout," "foreign assistance"); watch RFIs/Sources Sought notices — responding to RFIs is how you shape requirements before the RFP drops.

### 4.2 Compliance: FedRAMP 20x changed the game (June 2026)
- The [Consolidated Rules for 2026 (CR26)](https://www.fedramp.gov/20x/) replaced the old authorization regime. **Classes A/B/C now have a "Program path" — you can certify directly with FedRAMP, no federal agency sponsor required.** For a decade, sponsorship was the single biggest barrier for startups; it's gone for most SaaS.
- 20x uses machine-readable evidence (OSCAL) and continuous monitoring instead of 400-page documents — build your architecture 20x-native from day one (cloud-native on AWS GovCloud or Azure Government makes inheritance easier).
- Old Rev5 stops accepting new applications June 11, 2027 — do not start a Rev5 effort now.
- For state-only sales you don't need FedRAMP at all; **StateRAMP** (reciprocal with FedRAMP) covers most states that require anything.

### 4.3 Revenue ladder (realistic sequencing)
| Stage | Mechanism | Size | Timeline |
|---|---|---|---|
| 1. First dollars | Micro-purchases (government purchase card, <$10K, same-day) and Simplified Acquisition (<$250K, 30–90 days) | $5K–$250K | 0–6 months |
| 2. Credibility | **SBIR/STTR** Phase I ($50K–$300K) → Phase II ($750K–$2M). Not just DoD: NSF, HHS, DHS, ED all run programs. Phase III allows *sole-source* follow-on — the best-kept secret in federal contracting | $50K–$2M | 6–24 months |
| 3. Parallel track | **Subcontract to primes** already on the rebuild work: Nava PBC, Ad Hoc, Coforma, REI Systems, Booz Allen, Deloitte, Accenture (esp. on RHTP state work). Builds CPARS past performance without owning compliance burden | varies | 3–18 months |
| 4. Scale vehicle | **GSA Multiple Award Schedule** (6–12 months to get on, ~$15–25K in consultant/setup cost) — and for grants tech specifically, **SIN 518210GM**, which also unlocks state/local cooperative purchasing | $35B/yr flows through MAS | 12–24 months |
| 5. Enterprise | GWAC/IDIQ task orders (Alliant, OASIS+, CIO-SP4 — often via small-business lanes) | $1M+ | 24+ months |

Budget expectations: **18–24 months and $50K–$150K to first meaningful federal contract**; margins 10–20% vs. 30–40% commercial. State/local first-revenue is 2–4x faster.

### 4.4 What actually wins deals
- **Past performance (CPARS) > demos.** Federal buyers are risk-minimizers; your job is to make choosing you defensible. This is why the ladder above matters — each rung is manufactured past performance.
- **Sell to the mission owner, contract with the contracting officer.** Program offices (e.g., HHS Grants QSMO, State's F bureau, a state's RHTP program office) define requirements; the contracting shop executes. Build relationships with both, 6–12 months before an RFP.
- **Relationship infrastructure**: ACT-IAC and Professional Services Council (federal), NASCIO and NASPO (state CIOs/procurement), agency industry days, and the free APEX Accelerators (ex-PTAC) for hands-on proposal help. Each agency has an OSDBU (small-business office) whose literal job is to help you.
- **Hire one credible ex-agency person early** — a former grants-policy or program officer from your target agency is worth more than three salespeople. Post-2025, the market is full of experienced ex-feds (272K departures), many of whom want to fix what broke. This is a genuine talent-arbitrage moment.
- **Frame for the buyer's politics.** The same product is "efficiency and fraud prevention" to this administration (which is buying AI enthusiastically — GSA OneGov has ChatGPT/Claude/Gemini deployed to 3.4M federal employees) and "restoring capacity and transparency" to a Democratic Congress/administration. Grants-oversight software genuinely serves both. Do not build a company that only has a market under one party.

### 4.5 Timing strategy mapped to the political calendar
- **Now → Dec 2026**: Incorporate posture (SAM, capability statement); chase RHTP and state benefits-modernization RFPs (open now); respond to RFIs; note that FY2027 starts on a CR through Dec 11, so *new* federal program starts slip — plan around it.
- **2027**: FedRAMP 20x certification; SBIR Phase I/II; subcontracts on grants-modernization work; get on GSA MAS / SIN 518210GM. If Democrats take the House, oversight hearings will generate *mandated reporting requirements* — each mandate is a software requirement.
- **2028**: You now have past performance + vehicles + certification, exactly when FY2028–29 budgets and a possible administration transition unleash rebuild procurement (aid agency successor systems, Direct File 2.0, CFPB rebuild, agency re-staffing).
- The consistent lesson from 2021 (ARPA) and 2022 (IRA/BIL): **when Congress suddenly appropriates rebuild money, agencies buy whatever is already on the shelf and on a vehicle.** The winners positioned 18 months earlier.

---

## 5. Honest risks to the thesis

1. **"Resurrected" ≠ "funded for new software."** Court reinstatements restore old award amounts only (NEH explicitly: "NEH will not provide additional funding"). Software budgets come from appropriations and agency IT/working-capital funds, on a lag.
2. **Political whiplash cuts both ways.** A pocket-rescissions fight is live right now; the administration is still trying to claw back appropriated funds. Programs restored in 2026 could be re-frozen in 2027. Diversify across federal + state + adjacent private buyers (grantee institutions, implementing partners).
3. **Incumbents and primes.** Grants management has real competition (REI, Euna, Tyler, Nava on the HHS prime). Differentiate on the new post-2025 problems — reinstatement/closeout, oversight reporting, defensible AI — not on being "a modern grants system."
4. **Procurement is slow and CR-distorted.** Q1 FY27 awards are already expected to slip due to the December CR. Runway assumptions should treat federal revenue as a 2027–2028 event.
5. **The lobbying variable.** Free tax filing specifically has an organized industry opponent. Anything touching CFPB has bank lobby exposure. Price in political risk per market, not just per party.

---

## 6. Recommended next steps

1. **Pick one wedge** — my recommendation based on this research: *grants lifecycle tooling with a reinstatement/closeout/oversight-reporting focus*, sold first to states via cooperative purchasing and to grantee-side institutions, with SIN 518210GM as the federal scale path. It monetizes the chaos that exists *today* under either party, and it compounds toward the USAID-successor/rebuild thesis.
2. Validate with 15–20 discovery calls: state grants-office directors, university research-administration offices, NGO award-compliance leads, and 2–3 ex-USAID/State award-management officers (easy to find on LinkedIn post-RIF; many consult now).
3. Track these concrete signals: FY2027 omnibus contents (Dec 2026), November midterm results, Treasury's free-file task force report, State's monthly closeout reporting to Congress (if Shaheen's demand sticks), and RHTP RFP postings in TX/FL/OK (Q3 2026).
4. Register on SAM.gov this month regardless — it's free and takes four weeks you'll want back later.
