**AJZAKHANA**

Student Operating System · Arabic-first study & worship platform

**Product Requirements**

Functional and non-functional specification for the commercial release

**Document control**

  -----------------------------------------------------------------------
  **Field**         **Value**
  ----------------- -----------------------------------------------------
  Document          Ajzakhana --- Product Requirements Document

  Version           **2.2** (closes open decisions D-01/D-02/D-05; logs D-09;
                    records C-08 referral regression; auth migration; 25 Sept 2026)

  Status            Updated against codebase and owner decisions, 25 Sept 2026

  Product owner     Founder (sole accountable party)

  Commercial        Paid Study Rooms --- full launch 1 November 2026
  milestone         

  Currency          Egyptian Pound (EGP)

  Hard constraint   No paid third-party service, payment gateway or
                    metered API may be introduced

  Requirement count 64 functional · 34 non-functional

  Prioritisation    MoSCoW, with release mapping R1--R4
  scheme            
  -----------------------------------------------------------------------

**Release map used throughout this document**

  --------------------------------------------------------------------------
  **Code**   **Release**         **Definition**
  ---------- ------------------- -------------------------------------------
  R1         Beta --- early      Closed cohort of \~20 existing users at a
             October             reduced rate, in exchange for weekly
                                 feedback

  R2         Soft --- mid        Optional payment open to all; rooms remain
             October             free. Measures willingness to pay without
                                 coercion

  R3         Full --- 1 November Paywall activates for all users; grace
             2026                period ends

  R4         Post-launch         Deferred scope, dependent on R3 outcome
                                 against the success criteria

  S          Shipped             Already implemented and present in the
                                 codebase at the time of writing
  --------------------------------------------------------------------------

SECTION 01

**Product Vision and Context**

**1.1 Vision**

Ajzakhana is the **operating system for the Muslim student\'s day**. It
holds study, schedule, worship and rest in a single Arabic-first
surface, so that a student can see where the day actually went and
choose one small correction --- instead of reconstructing it across five
disconnected applications.

**1.2 Problem statement**

+-----------------------------------------------------------------------+
| **Problem statement**                                                 |
|                                                                       |
| **Egyptian university students** struggle to keep study and worship   |
| in one rhythm **because their day is split across a timer app, a      |
| calendar, a prayer app, a notes app and a group chat**. This          |
| fragmentation costs them visibility and produces a persistent sense   |
| of falling short in both areas at once. A successful solution will    |
| **increase the number of days on which a student records both a study |
| session and a worship entry**.                                        |
+-----------------------------------------------------------------------+

**1.3 Commercial model**

The core product --- day, subjects, worship, space, calendar --- remains
**free permanently**. The only paid surface is **Study Rooms**:
creation, joining, shared timer, room goals and leader roles. Access is
sold on two plans, billed monthly or annually, and collected by manual
bank transfer with administrator confirmation. Users unable to pay may
be granted access through a named grant programme presented without any
demeaning language in the interface.

  -------------------------------------------------------------------------
  **Plan**          **Seats**     **Monthly**   **Annual**    **Per seat /
                                                              month**
  ----------------- ------------- ------------- ------------- -------------
  Individual        1             40 EGP        400 EGP       40 EGP

  Organisation      Up to 5       180 EGP       1,800 EGP     **36 EGP**
  -------------------------------------------------------------------------

**Note for pricing communication:** the organisation plan is
approximately ten per cent cheaper per seat on both cycles. This creates
a monetisation loop --- an individual subscriber who recruits four
classmates lowers their own cost while increasing group engagement ---
and it must be stated explicitly on the pricing page (see FR-GRW-04).

**1.4 Target users**

  ------------------------------------------------------------------------
  **Persona**      **Individual student**      **Group organiser**
  ---------------- --------------------------- ---------------------------
  Profile          Egyptian undergraduate,     Student activity
                   18--24, Arabic-first,       coordinator or study-circle
                   mobile-primary              lead, often a senior
                                               student

  Primary job      \"Get through my university \"Keep my group consistent
                   day without falling short   and accountable\"
                   in worship\"                

  Pains            Day scattered across tools; No shared visibility;
                   starts a wird and does not  motivation decays; chasing
                   finish; constant sense of   people individually
                   shortfall                   

  Gains sought     A day that feels held       Group momentum; a single
                   together; visible proof of  place to see whether the
                   consistency                 circle is active

  Buying behaviour Price-sensitive; pays for   Buys the five-seat plan;
                   themselves                  evaluates cost per member

  Primary surface  Today, subjects, wird,      Study rooms, room goals,
                   focus timer                 leader controls
  ------------------------------------------------------------------------

**1.5 Value proposition canvas**

  -----------------------------------------------------------------------
  **Customer side**       **Product side**        **Implemented by**
  ----------------------- ----------------------- -----------------------
  **Job:** pass the       Unified day view        Today · Subjects ·
  university day without  combining schedule,     Calendar
  neglecting worship      tasks, prayers and wird 

  **Pain:** fragmentation Single Arabic-first     PWA with an offline
  across five             surface,                queue
  applications            offline-capable         

  **Pain:** starts a wird User-chosen reminder    FR-NTF-03
  and abandons it         time tied to an         
                          existing daily anchor   

  **Pain:** studies alone Shared rooms with a     Study Rooms
  and loses momentum      group timer and room    
                          goals                   

  **Gain:** proof of      Weekly rhythm report    Analytics ·
  consistency             and a shareable         achievement_shares
                          achievement             

  **Gain:** belonging     Group plan and room     Organisation plan
                          membership              
  -----------------------------------------------------------------------

**1.6 Competitive position**

  ------------------------------------------------------------------------
  **Dimension**       **Nearest competitor**    **Ajzakhana**
  ------------------- ------------------------- --------------------------
  Category features   Focus timer, prayer       Present --- parity, not
                      times, leaderboard, chat  differentiation
                      bot                       

  Worship integration Prayer times only         **Wird, adhkar, tasbih and
                                                Nawawi content integrated
                                                into the day**

  Rhythm indicator    Not offered               **Complete-rhythm day as a
                                                single combined measure**

  Offline behaviour   Not established           Offline queue with
                                                deferred sync

  Price point         Higher monthly, annual    Lower monthly; grant
                      discount, free trial      programme instead of a
                                                timed trial
  ------------------------------------------------------------------------

+-----------------------------------------------------------------------+
| **Evidence status of this section**                                   |
|                                                                       |
| The competitor comparison derives from the internal analysis file,    |
| which states explicitly that **no account was created and no          |
| in-account behaviour was tested**. Rows above are therefore marked as |
| claims pending validation, not verified facts. Validating them is a   |
| prerequisite for using any of this material in marketing copy.        |
+-----------------------------------------------------------------------+

SECTION 02

**Goals and Success Criteria**

**2.1 North star metric**

+-----------------------------------------------------------------------+
| **North star**                                                        |
|                                                                       |
| **Definition ---** Average number of **complete-rhythm days** per     |
| active user per week, where a complete-rhythm day is a calendar day   |
| on which the user recorded both a study session and a worship entry.  |
|                                                                       |
| **Rationale ---** It expresses the value the product uniquely         |
| promises, and it cannot be moved by vanity activity: neither studying |
| alone nor logging worship alone will raise it.                        |
|                                                                       |
| **Source ---** Derived from focus_sessions and daily_worship. The     |
| per-user form is already computed for the weekly report; only         |
| cross-user aggregation is missing.                                    |
|                                                                       |
| **Governance rule ---** Every proposed feature must answer one        |
| question before entering the backlog: **will this raise the average   |
| number of complete-rhythm days?** A feature that cannot answer it is  |
| not a priority.                                                       |
+-----------------------------------------------------------------------+

**2.2 Minimum success criteria for R3**

These thresholds are binding and must not be revised after the
measurement window opens. **Freeze date: October 31, 2026 (D-09, closed 25 Sept 2026).**
**Production was first accessible to users on 18 September 2026**; any
baseline or measurement referencing an earlier date is invalid.
**Note:** the referral row (row 6) is affected by regression C-08
(FR-GRW-03); the metric will read zero until the fix ships. They exist to prevent an ambiguous outcome
from being interpreted favourably in hindsight.

  -------------------------------------------------------------------------------
  **Funnel      **Measure**             **Target**   **A miss indicates**
  stage**                                            
  ------------- ----------------------- ------------ ----------------------------
  Acquisition   Unique users opening    **50**       Announcement reach, not
                the pricing page                     price

  Activation    Users reaching the      **20**       Price or payment method is
                transfer-confirmation                unconvincing
                step                                 

  Submission    Orders arriving in the  **15**       Friction inside the
                admin queue                          submission flow

  Revenue       Confirmed paid          **10**       Review latency or
                subscriptions                        post-submission withdrawal

  Retention     Renewals at day 60      **6 of 10**  **The product itself**

  Referral      Public shares           **5**        No moment users are proud of
                attributable to a new                
                signup                               
  -------------------------------------------------------------------------------

  -----------------------------------------------------------------------
  **Outcome**       **Decision**
  ----------------- -----------------------------------------------------
  **All targets     Continue. Next investment is payment automation and
  met**             support capacity, not new features.

  **Roughly half    Reprice rather than rebuild. Test a term-length
  met**             price, or lead acquisition with the organisation
                    plan.

  **Under one third Suspend collection. Return to discovery: ten
  met**             interviews about past behaviour, not stated intent.
  -----------------------------------------------------------------------

**2.3 Feature success metrics --- Study Rooms**

  -----------------------------------------------------------------------
  **Metric**       **Target**                           **Window**
  ---------------- ------------------------------------ -----------------
  Adoption         25% of active users create or join   3 months
                   at least one room                    

  Engagement       60% of users who join a room return  2 weeks
                   to a second room                     

  Retention impact Churn among room members 20% lower   6 months
                   than non-members                     

  Conversion       10 confirmed subscriptions; median   30 days
  efficiency       admin review latency under 12 hours  

  Satisfaction     NPS of 40 or above from one monthly  Monthly
                   in-app question                      

  Behaviour shift  30% more complete-rhythm days among  3 months
                   room members than non-members        

  Referral         5 public achievement shares          2 months
                   attributable to a new signup         
  -----------------------------------------------------------------------

SECTION 03

**Scope, Assumptions and Constraints**

**3.1 In scope for R1--R3**

-   Four subscription plans with the approved prices and a five-seat
    organisation ceiling.

-   Server-side and client-side room access control keyed to
    subscription, organisation membership or grant.

-   Pricing page and the manual transfer submission path.

-   Administrator order queue with confirm, reject and grant actions.

-   In-app announcement of the 1 November transition, and an e-mail
    export for manual sending.

-   Operator-facing analytics covering the six funnel stages in Section
    2.2.

-   Referral attribution on signup, and the per-seat pricing comparison
    on the pricing page.

-   Regression tests covering isolation, order confirmation, grants,
    grace period and the seat ceiling.

**3.2 Explicitly out of scope**

  -----------------------------------------------------------------------
  **Excluded**                  **Reason**
  ----------------------------- -----------------------------------------
  Locking any surface other     The free core is a positioning
  than Study Rooms              commitment, not a temporary state

  A timed free trial for rooms  The grace period to 1 November serves
  after R3                      this purpose; no trial mechanism is
                                retained

  Automated payment gateway     Violates the zero-cost constraint;
                                reconsider only if it becomes free or is
                                explicitly funded

  Multiple organisations per    Adds membership complexity with no
  user                          demonstrated demand

  Separate native store         The PWA covers the installed-app use case
  applications                  at zero distribution cost

  Tax documentation and         Requires professional advice; excluded
  invoicing                     from the product scope of this version

  Additional locales            Arabic-first is a deliberate constraint
                                of this release
  -----------------------------------------------------------------------

**3.3 Assumptions**

  ------------------------------------------------------------------------------
  **ID**    **Assumption**                          **How it will be tested**
  --------- --------------------------------------- ----------------------------
  A-01      A meaningful share of active users will R1 beta and R2 soft phase
            pay 40 EGP monthly for room access      

  A-02      Manual transfer is acceptable friction  Submission-to-confirmation
            for this audience                       drop-off in R2

  A-03      Rooms are the feature with the highest  R2 optional payment without
            willingness to pay                      any lock

  A-04      Worship integration is the durable      Renewal behaviour at day 60
            differentiator                          

  A-05      One person can review incoming orders   Review-latency measurement
            within 12 hours                         during R1

  A-06      Group buyers exist and respond to       Organisation plan uptake
            per-seat economics                      after FR-GRW-04
  ------------------------------------------------------------------------------

**3.4 Constraints and dependencies**

  -----------------------------------------------------------------------
  **Type**       **Statement**
  -------------- --------------------------------------------------------
  Cost           No dependency that issues an invoice may be introduced,
  constraint     including payment gateways, transactional e-mail
                 providers and metered APIs.

  Capacity       A single individual performs product, engineering,
  constraint     support and reconciliation. Scope must fit that
                 capacity.

  Date           1 November 2026 is fixed and externally communicated;
  constraint     scope flexes, the date does not.

  Platform       Authentication uses email and password (bcrypt, 12 rounds).
  dependency     OAuth provider dependency removed 18 September 2026.
                 Email is an identifier; no verification email is sent.

  Data           All metrics are computed from the application database;
  dependency     no external analytics store exists.

  Operational    Payment confirmation depends on the owner observing
  dependency     incoming transfers out of band.
  -----------------------------------------------------------------------

SECTION 04

**Functional Requirements**

Requirements are grouped by module. Each carries a stable identifier, a
MoSCoW priority, a release target and a verification method. Identifiers
are permanent: a withdrawn requirement is marked withdrawn rather than
deleted or renumbered.

  -----------------------------------------------------------------------
  **Column**    **Meaning**
  ------------- ---------------------------------------------------------
  Pri           MoSCoW priority: M must, S should, C could, W won\'t for
                this version

  Rel           Target release: R1 beta, R2 soft, R3 full launch, R4
                post-launch, S already shipped

  Verify        How satisfaction is demonstrated: test module, manual
                check, or measurement
  -----------------------------------------------------------------------

**4.1 Identity, access and isolation**

  --------------------------------------------------------------------------------------
  **ID**      **Requirement**                   **Pri**   **Rel**   **Verify**
  ----------- --------------------------------- --------- --------- --------------------
  FR-AUT-01   A visitor can sign in using email  M         S         password-auth.test
              and password and receive a                             
              session. **Note (18 Sept 2026):** OAuth                
              provider removed; email is an                          
              identifier only, not a verified                        
              contact channel.                                     

  FR-AUT-02   A signed-in user can sign out,    M         S         auth.logout.test
              invalidating the session on the                       
              server                                                

  FR-AUT-03   Every record is scoped to its     M         S         user-isolation.e2e
              owning user; no user can read or                      
              mutate another user\'s data                           

  FR-AUT-04   A designated owner identity is    M         S         Manual
              granted administrator role on                         
              first sign-in                                         

  FR-AUT-05   Administrator-only routes reject  M         S         user-isolation.e2e
              non-administrator sessions at the                     
              server, not only in the interface                     

  FR-AUT-06   A user can view and edit an       S         S         profile.validation
              academic profile holding college,                     
              department, year and semester                         
  --------------------------------------------------------------------------------------

**4.2 Daily plan**

  ----------------------------------------------------------------------------------------
  **ID**      **Requirement**                   **Pri**   **Rel**   **Verify**
  ----------- --------------------------------- --------- --------- ----------------------
  FR-DAY-01   A user sees a single day view     M         S         product.presentation
              combining prayers, tasks, wird,                       
              tasbih and the focus timer                            

  FR-DAY-02   A user can create, complete and   M         S         product.flows
              delete daily tasks                                    

  FR-DAY-03   Prayer times are shown for the    M         S         prayer.test
              user\'s configured timezone                           

  FR-DAY-04   A user can record a daily wird    M         S         quran.test
              against a chosen Quran preference                     

  FR-DAY-05   A user can run an individual      M         S         focus-timer.test
              focus session and have its                            
              duration recorded on completion                       

  FR-DAY-06   A user can record a rest          S         S         product.flows
              selection                                             

  FR-DAY-07   An interrupted focus session is   S         R4        focus-timer.test
              recorded as incomplete rather                         
              than discarded                                        
  ----------------------------------------------------------------------------------------

**4.3 Academic planning**

  --------------------------------------------------------------------------------------
  **ID**      **Requirement**                   **Pri**   **Rel**   **Verify**
  ----------- --------------------------------- --------- --------- --------------------
  FR-ACA-01   A user can define an academic     M         S         product.validation
              term with start and end dates                         

  FR-ACA-02   A user can create subjects within M         S         product.flows
              a term and open a subject detail                      
              view                                                  

  FR-ACA-03   A user can add items to a subject M         S         product.flows
              and mark them complete                                

  FR-ACA-04   A user can record exams and see   M         S         weekly-calendar
              them on the calendar                                  

  FR-ACA-05   The calendar presents the week    M         S         weekly-calendar
              with study load and exams                             
              together                                              

  FR-ACA-06   Weekly progress is computed from  S         S         weekly-progress
              completed items and sessions                          
  --------------------------------------------------------------------------------------

**4.4 Study rooms --- the paid surface**

  -----------------------------------------------------------------------------------
  **ID**      **Requirement**                   **Pri**   **Rel**   **Verify**
  ----------- --------------------------------- --------- --------- -----------------
  FR-ROM-01   An entitled user can create a     M         S         social.features
              study room and become its leader                      

  FR-ROM-02   An entitled user can join an      M         S         social.features
              existing room and appear in its                       
              member list                                           

  FR-ROM-03   A room leader can start a shared  M         S         live-experience
              session that all members observe                      

  FR-ROM-04   A room can hold goals visible to  M         S         social.features
              all members                                           

  FR-ROM-05   Room membership is capped by the  M         S         saas.test
              entitlement of the joining user,                      
              not the room                                          

  FR-ROM-06   Before 1 November all signed-in   M         S         saas.test
              users may create and join rooms                       
              without entitlement                                   

  FR-ROM-07   From 1 November, creating or      M         R3        saas.test
              joining a room requires an active                     
              entitlement; the room list stays                      
              visible and entry shows a clear                       
              message with a link to plans                          

  FR-ROM-08   Shared session state refreshes on S         R4        Manual + load
              user action and window focus,                         check
              with a polling interval no                            
              shorter than 10 seconds as a                          
              fallback                                              
  -----------------------------------------------------------------------------------


  FR-ROM-09   Room leaders can assign up to 5   S         **S**     room-discovery.test
              free-text labels to a room;                           
              labels appear on the room card                        
              and suggestion. Normalised, not                       
              validated against a closed list.                      
              (Shipped September 19 2026)                           

  FR-ROM-10   Signed-in students see college-   S         **S**     room-discovery.e2e.test
              matched room suggestions without                      
              a join code; narrowed by dept                         
              then year. Name, labels, member                       
              count and leader visible; code                        
              not exposed. **Open gap:** no                         
              leader control to hide a room                         
              from suggestions (decision                            
              pending owner approval).                              
              (Shipped September 19 2026)

  FR-ROM-11   **الجلسة الصامتة:** عند بدء        S         R4        live-experience
              المؤقت الجماعي يدخل القائد          
              "مود صامت" — يُجمَّد البورد،         
              وبعد انتهاء المؤقت تفتح نافذة         
              "أنهيت إيه؟" لكل عضو (حقل نص         
              واحد ≤ 140 حرف) قبل العودة           
              للبورد. الردود تُلحق تلقائيًا         
              بملخص الجلسة (FR-ROM-14).            

  FR-ROM-12   **تحدي الأسبوع:** القائد يضع        S         R4        social.features
              هدفًا نصيًا أسبوعيًا واحدًا           
              للغرفة. كل عضو يسجّل حالته           
              اليومية بأيقونة (✅ 🔄 ❌) بلا         
              نص. الحالة تظهر على بطاقة            
              الغرفة ولوحة الأعضاء.                
              لا دردشة — إشارة مرئية فقط.          

  FR-ROM-13   **شارة الغرفة الجماعية:** بعد        C         R4        social.features
              إكمال 5 جلسات جماعية تكسب           
              الغرفة شارة مشتركة تُضاف             
              لملف كل عضو وتقبل المشاركة          
              عبر achievement_shares.              
              مضاعف: كل 5 جلسات إضافية            
              شارة جديدة. لا تُمنح بأثر            
              رجعي على جلسات قبل تفعيل            
              الفيتشر.                             

  FR-ROM-14   **ملخص الجلسة التلقائي:** عند        S         R4        live-experience
              إنهاء المؤقت يُنشأ سجل يحوي:         
              التاريخ، المدة، أسماء الحاضرين،       
              الأهداف المحققة، وردود               
              FR-ROM-11. يُلحق بالبورد             
              كصفحة مؤرشفة بلا تعديل.             

  FR-ROM-15   **جدولة الجلسة:** القائد يختار        S         R4        social.features
              تاريخًا ووقتًا (Africa/Cairo)         
              لجلسة قادمة. يظهر شريط              
              "جلسة قادمة" على بطاقة الغرفة        
              وداخل /today لكل أعضاء الغرفة        
              حتى انتهاء الوقت. لا push            
              (NFR-CST-01) — Banner فقط.           

  FR-ROM-16   **غياب آمن:** عضو يضغط "غائب         S         R4        social.features
              اليوم" دون مغادرة الغرفة.            
              يظهر في قائمة الأعضاء كـ             
              "غائب" ولا يُحسب في نسبة            
              الإيقاع اليومية (FR-ROM-17)           
              لذلك اليوم. يُعاد ضبطه               
              تلقائيًا بمنتصف الليل.              

  FR-ROM-17   **مقياس إيقاع الدفعة:** رقم واحد     S         R4        Query check
              على بطاقة الغرفة: "X من Y            
              أعضاء اكتمل إيقاعهم اليوم"           
              (يوم إيقاع مكتمل = focus_session      
              + daily_worship لنفس اليوم).          
              لا درجات فردية مرئية للأعضاء —        
              مقياس جماعي فقط. يُحسب              
              كل 10 دقائق مع ALERT_POLL.          

**4.5 Subscription, entitlement and billing**

  -----------------------------------------------------------------------------------
  **ID**      **Requirement**                   **Pri**   **Rel**   **Verify**
  ----------- --------------------------------- --------- --------- -----------------
  FR-SUB-01   The system defines four plans:    M         S         saas.test
              individual monthly, individual                        
              annual, organisation monthly,                         
              organisation annual, at the                           
              approved prices                                       

  FR-SUB-02   A pricing page presents all four  M         S         Manual
              plans, the per-seat comparison                        
              and the grant route                                   

  FR-SUB-03   A user can submit a transfer      M         S         saas.test
              declaration recording the                             
              reference number and the plan                         
              claimed                                               

  FR-SUB-04   Payment identifiers are           M         **S**     Code review
              configured in the admin panel and                     
              never hardcoded in source.
              **Shipped:** identifiers read from
              DB only; no fallback in source.
              Verified in saas.payment-path.test.                             

  FR-SUB-05   A confirmed individual order      M         R2        saas.test
              opens room access for 30 days                         
              from confirmation                                     

  FR-SUB-06   A confirmed organisation order    M         R2        saas.test
              permits at most five member                           
              accounts; the sixth invitation is                     
              rejected                                              

  FR-SUB-07   A rejected order grants no access M         R2        saas.test
              and leaves an auditable record                        
              with a reason                                         

  FR-SUB-08   A grant opens room access until a M         R2        saas.test
              stated date and is recorded as a                      
              grant, never as a payment                             

  FR-SUB-09   A user can see their own          S         R4        Manual
              subscription status: type, expiry                     
              and outstanding orders                                

  FR-SUB-10   A discount code can be applied at C         R4        saas.test
              order creation                                        

  FR-SUB-11   A renewal order submitted before  S         R4        saas.test
              expiry does not interrupt access                      
              when confirmed in time                                

  FR-SUB-12   No external payment provider is   M         S         Code review
              invoked anywhere in the codebase                      

  FR-SUB-13   A user-initiated grant request    C         R4        Manual
              form                                                  
  -----------------------------------------------------------------------------------

**4.6 Administration console**

  ---------------------------------------------------------------------------------------
  **ID**      **Requirement**                   **Pri**   **Rel**   **Verify**
  ----------- --------------------------------- --------- --------- ---------------------
  FR-ADM-01   An administrator sees a queue of  M         S         Manual
              pending orders with submission                        
              time and claimed plan                                 

  FR-ADM-02   An administrator can confirm an   M         R2        saas.test
              order, which opens access                             
              immediately                                           

  FR-ADM-03   An administrator can reject an    M         R2        saas.test
              order with a recorded reason                          

  FR-ADM-04   An administrator can issue a      M         R2        saas.test
              grant to any user with an expiry                      
              date                                                  

  FR-ADM-05   An administrator can activate or  M         R2        Manual
              deactivate configured payment                         
              identifiers                                           

  FR-ADM-06   Every administrative action is    M         S         business.validation
              written to an audit log with                          
              actor, action, reason and                             
              timestamp                                             

  FR-ADM-07   An administrator can export the   S         **S**     Manual
              user e-mail list for manual                           
              sending. **Shipped:** download
              button on /admin/reports; no SMTP
              (within NFR-CST-01). Manual send
              only.                                               

  FR-ADM-08   The console displays median       S         R3        Query check
              review latency for the last 30                        
              days                                                  
  ---------------------------------------------------------------------------------------

**4.7 Notifications and reminders**

  -------------------------------------------------------------------------------------
  **ID**      **Requirement**                   **Pri**   **Rel**   **Verify**
  ----------- --------------------------------- --------- --------- -------------------
  FR-NTF-01   A user can set notification       M         S         notifications.e2e
              preferences per category                              

  FR-NTF-02   Room events generate notification M         S         notifications.e2e
              records for members                                   

  FR-NTF-03   A user can choose a fixed daily   S         R4        notifications.e2e
              time for a wird reminder,                             
              anchored to an existing routine.
              **Gap:** preferences UI ships and
              saves, but /api/scheduled/reminders
              returns 501; no delivery mechanism
              exists within NFR-CST-01. Settings
              UI must show a visible notice that
              reminders are not yet active.
              Delivery deferred to R4.                       

  FR-NTF-04   An in-app banner announces the 1  M         S         Manual
              November transition to all users,                     
              dismissible and reappearing                           
              weekly until the date                                 

  FR-NTF-05   A subscription expiry reminder is C         R4        Manual
              shown seven days before expiry                        

  FR-NTF-06   Notification volume per user per  S         R4        notifications.e2e
              day is capped to avoid fatigue                        
  -------------------------------------------------------------------------------------

**4.8 Analytics**

  -----------------------------------------------------------------------------------
  **ID**      **Requirement**                   **Pri**   **Rel**   **Verify**
  ----------- --------------------------------- --------- --------- -----------------
  FR-ANL-01   A user sees a weekly rhythm       M         S         weekly-progress
              report covering study minutes,                        
              worship and rest                                      

  FR-ANL-02   The weekly report shows the       M         S         weekly-progress
              user\'s active-day count out of                       
              seven                                                 

  FR-ANL-03   An operator view reports daily    M         R3        Query check
              signups, weekly and monthly                           
              active users                                          

  FR-ANL-04   An operator view reports the six  M         S         Query check
              funnel stages defined in Section                      
              2.2                                                   

  FR-ANL-05   An operator view reports the      M         R3        Query check
              north star: average                                   
              complete-rhythm days per active                       
              user per week                                         

  FR-ANL-06   An operator view reports room     S         R4        Query check
              adoption, repeat-room rate and                        
              member-versus-non-member                              
              retention                                             

  FR-ANL-07   A single monthly in-app           S         R4        Manual
              satisfaction question is                              
              presented and its responses                           
              stored                                                

  FR-ANL-08   The operator view is rendered as  M         R3        Design review
              plain tabular output before any                       
              charting is introduced                                
  -----------------------------------------------------------------------------------

**4.9 Growth and referral**

  -----------------------------------------------------------------------------------
  **ID**      **Requirement**                   **Pri**   **Rel**   **Verify**
  ----------- --------------------------------- --------- --------- -----------------
  FR-GRW-01   A user can share an achievement   M         S         social.features
              as a private, link-only or public                     
              artefact                                              

  FR-GRW-02   A share action is offered at the  S         R4        Manual
              moment an achievement is earned,                      
              not only from a settings surface                      

  FR-GRW-03   A signup arriving through a share S         **S**     social.features
              link records the originating                          
              share token against the new user.
              **⚠ REGRESSION (C-08):** cookie is
              written by AchievementShare.tsx but
              createPasswordUser does not read it.
              Column exists; metric reads zero
              permanently. Fix required before R3
              measurement window opens.                      

  FR-GRW-04   The pricing page states the       S         R2        Manual
              per-seat comparison between the                       
              individual and organisation plans                     

  FR-GRW-05   An operator view reports shares   S         R4        Query check
              created and signups attributable                      
              to them                                               
  -----------------------------------------------------------------------------------

**4.10 Content and offline**

  -----------------------------------------------------------------------------------
  **ID**      **Requirement**                   **Pri**   **Rel**   **Verify**
  ----------- --------------------------------- --------- --------- -----------------
  FR-CNT-01   The Forty Nawawi collection is    S         S         nawawi40.test
              browsable in-app                                      

  FR-CNT-02   Quran wird preferences are        M         S         quran.test
              configurable per user                                 

  FR-OFF-01   The application is installable as M         S         install-prompt
              a progressive web app                                 

  FR-OFF-02   Actions taken without             M         S         offline.test
              connectivity are queued and                           
              replayed on reconnection                              

  FR-OFF-03   A queued action that fails on     S         R4        offline.test
              replay surfaces a recoverable                         
              error rather than being dropped                       
              silently                                              
  -----------------------------------------------------------------------------------

**4.11 Withdrawn requirements**

  --------------------------------------------------------------------------
  **ID**      **Requirement**                        **Disposition**
  ----------- -------------------------------------- -----------------------
  FR-SUB-W1   Fourteen-day free trial of study rooms Withdrawn. Superseded
                                                     by the grace period to
                                                     1 November. The
                                                     residual constant must
                                                     be removed from source.

  FR-UI-W1    Internal component gallery             **Closed (D-05):**
                                                     ComponentShowcase.tsx
                                                     and AIChatBox.tsx
                                                     deleted in commit
                                                     dd18167, 14 Sept 2026.
                                                     No further action.
  --------------------------------------------------------------------------

SECTION 05

**Non-Functional Requirements**

Non-functional requirements are stated with a measurable target wherever
a target is meaningful. Where the current implementation does not yet
meet the target, the gap is named explicitly rather than softened --- an
unmet stated target is useful; an unstated one is not.

**5.1 Performance and scalability**

  -----------------------------------------------------------------------------
  **ID**       **Category**   **Requirement**           **Target**   **Rel**
  ------------ -------------- ------------------------- ------------ ----------
  NFR-PRF-01   Response time  Day view renders usable   Under 3 s    R3
                              content on a mid-range                 
                              Android device over 3G                 

  NFR-PRF-02   API latency    Read endpoints respond at Under 400 ms R3
                              the median                             

  NFR-PRF-03   Polling cost   No client surface polls   ≥ 10 s       R4
                              more frequently than the               
                              stated floor; shared                   
                              session state uses action              
                              and focus triggers                     

  NFR-PRF-04   Payload        Request bodies are        2 MB         S
                              bounded                                

  NFR-SCL-01   Concurrency    The system sustains the   200 users    R3
                              R3 target cohort                       
                              concurrently without                   
                              degradation                            

  NFR-SCL-02   Query cost     Operator analytics run    Under 5 s    R3
                              against indexed columns                
                              and complete within an                 
                              interactive budget                     
  -----------------------------------------------------------------------------

**5.2 Security**

  ------------------------------------------------------------------------------
  **ID**       **Category**    **Requirement**           **Target**   **Rel**
  ------------ --------------- ------------------------- ------------ ----------
  NFR-SEC-01   Tenant          Every data access is      No           S
               isolation       filtered by the           exceptions   
                               authenticated user\'s                  
                               identity on the server                 

  NFR-SEC-02   Authorisation   Privileged actions are    No           S
                               authorised server-side;   exceptions   
                               interface hiding is never              
                               the only control                       

  NFR-SEC-03   Secret handling Credentials and signing   No           S
                               secrets come from         exceptions   
                               environment configuration              
                               and never appear in                    
                               source or logs                         

  NFR-SEC-04   Rate limiting   Authentication and        To be set    R2
                               order-creation endpoints               
                               are rate limited per                   
                               client                                 

  NFR-SEC-05   Transport       All traffic is served     100%         S
                               over TLS; no mixed                     
                               content                                

  NFR-SEC-06   Headers         Standard security         Baseline set R3
                               response headers are                   
                               applied at the                         
                               application edge                       

  NFR-SEC-07   Input           All mutating endpoints    100%         S
               validation      validate input against a               
                               schema before use                      

  NFR-SEC-08   Dependency      Known-vulnerable          Per release  R3
               hygiene         dependencies are reviewed              
                               before each release                    
  ------------------------------------------------------------------------------

**5.3 Privacy and data protection**

  -----------------------------------------------------------------------------
  **ID**       **Category**   **Requirement**           **Target**   **Rel**
  ------------ -------------- ------------------------- ------------ ----------
  NFR-PRV-01   Data           Only data required for a  No           S
               minimisation   stated requirement is     exceptions   
                              collected                              

  NFR-PRV-02   Sensitive      Worship records are       No           R3
               categories     treated as sensitive:     exceptions   
                              never shared, never used               
                              for targeting, never                   
                              exposed in any public                  
                              artefact                               

  NFR-PRV-03   Share safety   A public achievement      No           R3
                              artefact discloses no     exceptions   
                              worship detail and no                  
                              personal identifier                    
                              beyond the display name                

  NFR-PRV-04   Retention      A documented retention    Documented   R4
                              period exists for each                 
                              data category                          

  NFR-PRV-05   Deletion       A user can request        Within 30    R4
                              account deletion and have days         
                              their records removed                  

  NFR-PRV-06   Transparency   A plain-language          Published    R3
                              statement describes what               
                              is collected and why                   

  NFR-PRV-07   External       Handling of worship and   Completed    R3
               review         academic data is reviewed              
                              with a qualified                       
                              professional before R3                 
  -----------------------------------------------------------------------------

**5.4 Availability, backup and recovery**

  -----------------------------------------------------------------------------
  **ID**       **Category**   **Requirement**           **Target**   **Rel**
  ------------ -------------- ------------------------- ------------ ----------
  NFR-AVL-01   Uptime         Monthly availability of   99.0%        R3
                              the core day surface                   

  NFR-AVL-02   Degradation    If the room service is    No hard      R3
                              unavailable, the free     coupling     
                              surfaces continue to                   
                              function                               

  NFR-BAK-01   Backup         The database is backed up Daily;       R3
                              on a defined schedule     monthly test 
                              with restores verified                 

  NFR-BAK-02   Recovery       Recovery point and        RPO 24 h ·   R3
                              recovery time objectives  RTO 4 h      
                              are stated and achievable              

  NFR-BAK-03   Continuity     Credentials and           Documented   R3
                              deployment steps are                   
                              documented so that a                   
                              second person could                    
                              restore service                        
  -----------------------------------------------------------------------------

**5.5 Usability, accessibility and localisation**

  -----------------------------------------------------------------------------
  **ID**       **Category**   **Requirement**           **Target**   **Rel**
  ------------ -------------- ------------------------- ------------ ----------
  NFR-USA-01   Direction      The entire interface      No           S
                              renders correctly         exceptions   
                              right-to-left                          

  NFR-USA-02   Mobile first   All primary flows are     100%         S
                              usable at 360 px width                 
                              without horizontal                     
                              scrolling                              

  NFR-USA-03   Contrast       Text and interactive      WCAG AA      R4
                              elements meet a                        
                              recognised contrast                    
                              standard in both themes                

  NFR-USA-04   Keyboard       All interactive controls  100%         R4
                              are reachable and                      
                              operable by keyboard                   

  NFR-USA-05   Tone           Grant and payment         Editorial    R2
                              language never implies    review       
                              inferiority or charity                 

  NFR-USA-06   Error messages Every blocked action      100%         R3
                              states the reason and the              
                              next step, in Arabic                   

  NFR-LOC-01   Locale         Arabic is the only        Single       R3
                              supported locale in this  locale       
                              version; the constraint                
                              is recorded, not hidden                

  NFR-LOC-02   Time           All date and time         100%         S
                              handling respects the                  
                              user\'s configured                     
                              timezone                               
  -----------------------------------------------------------------------------

**5.6 Maintainability, observability and testability**

  -----------------------------------------------------------------------------
  **ID**       **Category**   **Requirement**           **Target**   **Rel**
  ------------ -------------- ------------------------- ------------ ----------
  NFR-MNT-01   Type safety    The project type-checks   Zero errors  S
                              cleanly                                

  NFR-MNT-02   Dead code      No unreachable page or    Zero         R2
                              component ships in the                 
                              client bundle                          

  NFR-MNT-03   Stale          No exported constant      Zero         R2
               constants      exists without a live                  
                              consumer or a documented               
                              reason                                 

  NFR-MNT-04   Formatting     A single formatter        Enforced     S
                              configuration governs the              
                              repository                             

  NFR-TST-01   Automation     Type-check and the full   Enforced     S
                              test suite run                         
                              automatically on every                 
                              push                                   

  NFR-TST-02   Critical       Isolation, order          5 of 5       R3
               coverage       confirmation, grants,                  
                              grace period and the seat              
                              ceiling each have a                    
                              dedicated test                         

  NFR-TST-03   Payment path   The order submission and  Present      S
                              confirmation flow has a                
                              dedicated test module                  

  NFR-OBS-01   Error capture  Server errors are         Structured   R3
                              captured with enough      logs         
                              context to reproduce them              

  NFR-OBS-02   Operational    A daily summary of errors Daily        R3
               digest         and order-queue depth                  
                              reaches the operator                   

  NFR-OBS-03   Audit trail    Administrative actions    100%         S
                              are attributable,                      
                              reasoned and timestamped               
  -----------------------------------------------------------------------------

**5.7 Commercial and cost constraints**

  -------------------------------------------------------------------------------
  **ID**       **Category**     **Requirement**           **Target**   **Rel**
  ------------ ---------------- ------------------------- ------------ ----------
  NFR-CST-01   Zero-invoice     No dependency that issues No           S
               rule             a bill may be added       exceptions   
                                without an explicit                    
                                written exception                      

  NFR-CST-02   Analytics cost   All product metrics are   No external  R3
                                computable from the       store        
                                application database                   
                                alone                                  

  NFR-CST-03   Infrastructure   Cost per active room is   Reviewed     R4
                                tracked and reviewed                   
                                monthly                                
  -------------------------------------------------------------------------------

SECTION 06

**Acceptance Criteria**

Criteria are written in Given / When / Then form and extended with the
advance condition, the failure branch and the external error case. The
happy path alone is not an acceptance criterion.

**AC-01 --- Paywall activation for an unentitled user**

  ------------------------------------------------------------------------
  **Clause**   **Statement**
  ------------ -----------------------------------------------------------
  Given        the date is on or after 1 November 2026 and the signed-in
               user holds no active entitlement

  When         the user opens the rooms list and attempts to enter a room

  Then         the list remains visible, entry is refused, and a message
               in Arabic states that room access requires a subscription
               and links to the plans page

  Advance      the user must be signed in; the grace period must have
               ended

  Failure      if the entitlement check cannot complete, access is refused
               and the message states a temporary problem rather than a
               subscription requirement

  Error        if the plans page is unavailable, the message still
               explains the restriction and offers a contact route
  ------------------------------------------------------------------------

**AC-02 --- Confirmation of an individual transfer**

  ------------------------------------------------------------------------
  **Clause**   **Statement**
  ------------ -----------------------------------------------------------
  Given        a submitted order for the individual monthly plan exists in
               the queue

  When         an administrator confirms it

  Then         room access opens for 30 days from the moment of
               confirmation and the order is recorded as a payment

  Advance      the administrator must have verified the reference against
               the received transfer out of band

  Failure      if the same order is confirmed twice, the second
               confirmation is rejected and the access window is not
               extended

  Error        if the write fails partway, no access is granted and the
               order remains pending rather than entering an indeterminate
               state
  ------------------------------------------------------------------------

**AC-03 --- Organisation seat ceiling**

  ------------------------------------------------------------------------
  **Clause**   **Statement**
  ------------ -----------------------------------------------------------
  Given        a confirmed organisation subscription with five occupied
               seats

  When         the owner invites a sixth account

  Then         the invitation is refused and the interface states the seat
               count and how many are available

  Advance      the owner\'s subscription must be active and the invited
               account must already be registered

  Failure      if a member is removed after the refusal, a new invitation
               succeeds without the owner repeating any prior step

  Error        if the seat count cannot be read, the invitation is blocked
               rather than allowed, so the ceiling can never be exceeded
               by a read failure
  ------------------------------------------------------------------------

**AC-04 --- Grant issuance**

  ------------------------------------------------------------------------
  **Clause**   **Statement**
  ------------ -----------------------------------------------------------
  Given        a user has requested assistance and an administrator has
               approved it

  When         the administrator issues a grant with an expiry date

  Then         room access opens until that date and the record appears in
               the console as a grant, never as a payment

  Advance      the target user account must exist

  Failure      an expired grant closes access on the stated date with
               prior in-app notice

  Error        no interface text anywhere describes the user as unable to
               pay
  ------------------------------------------------------------------------

**AC-05 --- Referral attribution on signup**

  ------------------------------------------------------------------------
  **Clause**   **Statement**
  ------------ -----------------------------------------------------------
  Given        a visitor opens a public achievement link carrying a share
               token

  When         the visitor completes signup in the same session

  Then         the originating share token is stored against the new user
               record

  Advance      the share must be public or link-visible and its token must
               be valid

  Failure      if the token is unrecognised, signup completes normally
               with no attribution recorded

  Error        attribution failure never blocks signup
  ------------------------------------------------------------------------

**AC-06 --- Operator funnel view**

  ------------------------------------------------------------------------
  **Clause**   **Statement**
  ------------ -----------------------------------------------------------
  Given        an administrator opens the operator analytics view

  When         a 30-day window is selected

  Then         the six funnel counts from Section 2.2 are displayed
               together with each target and the variance

  Advance      the requesting session must hold the administrator role

  Failure      if one query fails, the remaining figures still render and
               the failed metric is labelled unavailable rather than shown
               as zero

  Error        no figure is ever displayed without its measurement window
  ------------------------------------------------------------------------

SECTION 07

**Data Model and Tracking Plan**

**7.1 Data model overview**

  ----------------------------------------------------------------------------
  **Domain**          **Representative tables**   **Supports**
  ------------------- --------------------------- ----------------------------
  Identity            users, academic_profiles,   FR-AUT-01 to 06;
                      user_settings               segmentation by college and
                                                  year

  Daily plan          daily_tasks, daily_worship, FR-DAY-01 to 07; north star
                      focus_sessions,             computation
                      rest_selections             

  Academic            academic_terms, subjects,   FR-ACA-01 to 06
                      subject_items,              
                      academic_exams              

  Rooms               study_rooms,                FR-ROM-01 to 08; engagement
                      study_room_members,         metrics
                      study_room_sessions,        
                      study_room_goals            

  Commercial          business_plans,             FR-SUB-01 to 13; conversion
                      subscription_orders,        and review latency
                      user_access_grants,         
                      organizations,              
                      organization_members        

  Administration      business_payment_methods,   FR-ADM-01 to 08
                      business_discounts,         
                      business_audit_logs         

  Notifications       notification_preferences,   FR-NTF-01 to 06
                      reminder_events,            
                      room_notification_events    

  Growth              achievement_shares          FR-GRW-01 to 05; requires
                                                  one new attribution column
                                                  on users

  Content             quran_wird_preferences,     FR-CNT-01 to 02
                      favorite_sources,           
                      canvas_cards                
  ----------------------------------------------------------------------------

**7.2 Tracking plan**

No external analytics platform is introduced. Each metric below is a
query against tables that already exist, which satisfies NFR-CST-02.

  ---------------------------------------------------------------------------
  **Metric**       **Source**             **Definition**
  ---------------- ---------------------- -----------------------------------
  Signups          users.createdAt        Count of new accounts per day

  Active users     users.lastSignedIn     Distinct users signing in within a
                                          7-day and 30-day window

  Activation       focus_sessions +       First calendar day on which both
                   daily_worship          appear for a user

  North star       Same two tables        Average count of days per week
                                          where both appear, across active
                                          users

  Room adoption    study_room_members     Distinct users joining or creating
                                          at least one room

  Repeat rooms     study_room_members     Share of room users appearing in a
                                          second distinct room

  Conversion       subscription_orders    Orders by status over the window

  Review latency   subscription_orders    Median of reviewedAt − createdAt
                                          over confirmed orders

  Referral         achievement_shares +   Signups carrying a valid
                   attribution column     originating share token

  Segmentation     academic_profiles      Any metric above, split by college,
                                          year or semester
  ---------------------------------------------------------------------------

SECTION 08

**Release Plan and Governance**

**8.1 Staged release**

  ------------------------------------------------------------------------
  **Rel**   **Window**     **Content**             **Exit condition**
  --------- -------------- ----------------------- -----------------------
  R1        Early October  Closed beta with \~20   Payment path completes
                           active users at a       end to end; review
                           reduced rate; full      latency measured
                           payment path exercised  

  R2        Mid October    Optional payment open   Willingness-to-pay
                           to all, rooms still     signal recorded; no
                           free; pricing page,     open defect in the
                           per-seat comparison,    order flow
                           transition banner, rate 
                           limiting, CI            

  R3        1 November     Paywall activates;      Measured against the
                           operator analytics      Section 2.2 criteria at
                           live; privacy statement day 30 and day 60
                           published               

  R4        Post-launch    Deferred scope: expiry  Re-prioritised against
                           reminders, discount     the R3 outcome
                           codes, grant request    
                           form, polling           
                           reduction,              
                           accessibility work      
  ------------------------------------------------------------------------

**8.2 Rollback and abort criteria**

  -----------------------------------------------------------------------
  **Trigger**               **Response**
  ------------------------- ---------------------------------------------
  Order submission defect   Suspend the paywall, restore free access,
  affecting more than 20%   fix, re-announce with a new date
  of attempts               

  Review backlog exceeds 48 Pause new paid announcements; clear the queue
  hours                     before further promotion

  Acquisition stage below   Stop and diagnose reach before spending
  one third of target at    further effort on conversion
  day 14                    

  Any data exposure across  Immediate suspension of the affected surface;
  users                     incident record; fix before restoration
  -----------------------------------------------------------------------

**8.3 Open decisions and approval log**

  ------------------------------------------------------------------------
  **ID**   **Decision**               **Provisional    **Required before**
                                      position**       
  -------- -------------------------- ---------------- -------------------
  D-01     Does the organisation      **CLOSED 25 Sept 2026:**  --
           owner occupy one of the    Yes. Owner counts as
           five seats?               seat 1 of 5. Confirmed
                                     by codebase behaviour.                                 

  D-02     Do rooms created before    **CLOSED 25 Sept 2026:**  --
           the cutover remain         List visible; entry
           readable after it?         requires entitlement.
                                     FR-ROM-07 is the
                                     implementation.      

  D-03     Final confirmation of the  Confirmed ---    R1
           collection identifiers     InstaPay         
                                      01154061733 and  
                                      Vodafone Cash    
                                      01032868503,     
                                      verified by the  
                                      owner            

  D-04     Dedicated collection       Recommended; not R2
           account separate from      decided          
           personal use                                

  D-05     Disposition of the         **CLOSED:** Deleted in   --
           internal component gallery commit dd18167,
                                   14 Sept 2026. Both
                                   files removed.     

  D-06     Refund position for a      Confirmed 17     R2
           confirmed payment          Sept 2026 --- no 
                                      refund after     
                                      admin            
                                      confirmation;    
                                      disclosed to the 
                                      student before   
                                      completing the   
                                      transfer         
  ------------------------------------------------------------------------


  D-09     Metrics measurement freeze   **CLOSED 25 Sept 2026:**  --
           date --- when are the         October 31, 2026
           Section 2.2 targets           (day before R3).
           considered immutable?         Any revision after
                                         this date requires
                                         explicit owner
                                         record with reason.

+-----------------------------------------------------------------------+
| **Approval discipline for a single-owner product**                    |
|                                                                       |
| An approval does not require a second person; it requires a           |
| **record**. Each decision above must be closed with four fields ---   |
| decision, date, reason, approver --- before its stated release. The   |
| reason field is the one that matters: without it the same debate      |
| recurs three months later with no memory of why it was settled.       |
+-----------------------------------------------------------------------+

SECTION 09

**Risks and Traceability**

**9.1 Risk register**

  -------------------------------------------------------------------------------
  **Risk**                **P**   **I**   **Score**   **Mitigation**
  ----------------------- ------- ------- ----------- ---------------------------
  Founder capacity or     4       5       **20**      Staged release; documented
  burnout                                             runbook; weekly capacity
                                                      ceiling

  Ambiguous launch result 5       4       **20**      Section 2.2 criteria
                                                      written and frozen before
                                                      R3

  Price is wrong,         3       5       **15**      R1 and R2 surface the price
  discovered late                                     signal first

  Payment defect at       3       5       **15**      NFR-TST-03 plus full-path
  cutover                                             exercise during R1

  Review backlog exceeds  3       4       12          Latency target; capped beta
  capacity                                            cohort; batch review

  Referral metric silent   3       5       **15**      Fix createPasswordUser
  regression (C-08)                                    to read ajzakhana_ref
                                                        cookie before R3.
                                                        Until fixed, row 6 of
                                                        funnel always = 0.
  Reconciliation error on 3       4       12          D-04; per-order reference
  a mixed payment stream                              captured at submission

  Data-protection         3       4       12          NFR-PRV-07 --- professional
  obligations unclear                                 review before R3

  Infrastructure cost     2       4       8           NFR-PRF-03 and NFR-CST-03
  outruns revenue                                     

  Competitor price        3       3       9           Differentiation rests on
  response                                            worship integration, not
                                                      price
  -------------------------------------------------------------------------------

**9.2 Traceability matrix --- commercial scope**

  -----------------------------------------------------------------------------------------
  **Requirement**   **Module**                **Test**          **Metric**    **Status**
  ----------------- ------------------------- ----------------- ------------- -------------
  FR-SUB-01         server/saas.ts            saas.test         Conversion    Shipped

  FR-ROM-07         server/saas.ts            saas.test         Adoption      Open

  FR-SUB-02         pages/Pricing             **Manual**        Acquisition   **Shipped**

  FR-SUB-03         subscription_orders       **saas.test**     Submission    **Shipped**

  FR-ADM-01         pages/AdminDashboard      **saas.test**     Review        **Shipped**
                                                                latency       

  FR-ADM-02         subscription_orders       saas.test         Revenue       Shipped

  FR-SUB-08         user_access_grants        saas.test         ---           Shipped

  FR-NTF-04         ---                       Manual            Acquisition   **Shipped**

  FR-ADM-07         ---                       ---               ---           **Open**

  FR-ANL-04         ---                       Query check       All six       **Shipped**

  FR-GRW-03         achievement_shares        social.features   Referral      **Shipped**

  FR-UI-W1          (deleted dd18167)         ---               ---           **Deleted
                                                                              14 Sept 2026**
  -----------------------------------------------------------------------------------------

+-----------------------------------------------------------------------+
| **How to read the gaps**                                              |
|                                                                       |
| As of 18 Sept 2026, six of the seven previously-flagged rows have     |
| shipped with test coverage; FR-ADM-07 (e-mail export) remains open,   |
| and FR-UI-W1 (component gallery) remains orphaned pending the         |
| founder's D-05 disposal decision. The matrix stays a deliverable of   |
| this document, updated as the codebase changes, rather than a         |
| one-time snapshot.                                                    |
+-----------------------------------------------------------------------+

SECTION 10

**Glossary**

  -----------------------------------------------------------------------
  **Term**            **Definition**
  ------------------- ---------------------------------------------------
  Complete-rhythm day A calendar day on which a user recorded both a
                      study session and a worship entry

  Entitlement         An active right to use study rooms, arising from a
                      confirmed payment, organisation membership or grant

  Grace period        The window before 1 November 2026 during which all
                      users may use rooms without entitlement

  Grant               Administrator-issued access for a user who cannot
                      pay, recorded separately from payments

  Minimum Success     The smallest measurable outcome that must be
  Criteria            achieved for the release to count as successful

  MoSCoW              Priority scheme: Must, Should, Could, Won\'t have
                      for this version

  North star metric   The single measure that best expresses delivered
                      value

  Operator view       Analytics intended for the product owner, distinct
                      from the user\'s own weekly report

  Order               A user-submitted declaration that a manual transfer
                      was made, awaiting administrator review

  Review latency      Elapsed time between order submission and
                      administrator decision

  Seat                One account occupying a place within an
                      organisation subscription

  Share token         The unique identifier attached to a shared
                      achievement artefact, used for referral attribution
  -----------------------------------------------------------------------

+-----------------------------------------------------------------------+
| **Document intent**                                                   |
|                                                                       |
| **What changed from the previous draft ---** The earlier internal     |
| document described **what would be built**. This version adds the     |
| three things it lacked: a measurable definition of success,           |
| non-functional requirements with targets, and traceability between    |
| requirements, code, tests and metrics.                                |
|                                                                       |
| **How to use it ---** Sections 2, 6 and 8 are operative before 1      |
| November; 4 and 5 are reference; 9 is reviewed weekly.                |
|                                                                       |
| **Standing rule ---** A requirement without an acceptance criterion   |
| is a wish; a release without a success criterion is a guess.          |
+-----------------------------------------------------------------------+

Ajzakhana PRD v2.0 · draft for approval · payment identifiers
intentionally omitted · not legal, tax or accounting advice
