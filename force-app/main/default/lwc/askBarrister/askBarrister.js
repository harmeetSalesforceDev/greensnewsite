import { LightningElement } from 'lwc';
const GREENS_LIST_HELP_MESSAGE =
    `I'm the Greens List barrister search — I can help you find barristers by name, seniority, years at the bar, gender, accreditations (like Silk, Reader, Mediator, Arbitrator), or area of practice. Try asking something like "find a female Silk in family law" or "who handles insurance disputes with 10+ years experience".`;

const BARRISTER_NAMES = [
    {
        name: 'Mark E Dean KC',
        profileUrl: 'https://www.greenslist.com.au/s/barrister/00396000002McxhAAC/mark-e-dean-kc'
    },
    {
        name: 'John Smith',
        profileUrl: null
    },
    {
        name: 'Sarah Johnson',
        profileUrl: null
    }
];


const PRACTICE_AREA_KEYWORDS = [
    {
        area: 'Agricultural Law',
        keywords: [
            'agricultural', 'agriculture', 'farming',
            'farm law', 'agricultural disputes',
            'rural law', 'agribusiness', 'farm disputes',
            'agricultural industry'
        ]
    },
    {
        area: 'Alternative Dispute Resolution',
        keywords: [
            'alternative dispute resolution', 'adr',
            'mediation', 'mediator', 'arbitration',
            'arbitrator', 'dispute resolution',
            'conflict resolution', 'conciliation',
            'settlement disputes'
        ]
    },
    {
        area: 'Appellate',
        keywords: [
            'appellate', 'appeal', 'appeals',
            'appeal court', 'appeal proceedings',
            'appellate advocacy', 'appellate litigation'
        ]
    },
    {
        area: 'Bankruptcy and Insolvency',
        keywords: [
            'bankruptcy', 'insolvency', 'liquidation',
            'winding up', 'receivership', 'administration',
            'creditor rights', 'debt recovery',
            'financial distress', 'insolvent companies'
        ]
    },
    {
        area: 'Building and Construction',
        keywords: [
            'building', 'construction', 'builder disputes',
            'building disputes', 'construction disputes',
            'building defects', 'construction contracts',
            'engineering disputes', 'infrastructure disputes',
            'architectural disputes', 'building industry'
        ]
    },
    {
        area: 'Civil Procedure Law',
        keywords: [
            'civil procedure', 'civil litigation',
            'court procedure', 'court proceedings',
            'procedural law', 'litigation procedure',
            'civil court', 'civil claims'
        ]
    },
    {
        area: 'Commercial',
        keywords: [
            'commercial', 'business law', 'business disputes',
            'contract disputes', 'commercial contracts',
            'trade disputes', 'business litigation',
            'partnership disputes', 'contract law',
            'commercial transactions'
        ]
    },
    {
        area: 'Common Law and Personal Injury',
        keywords: [
            'common law', 'personal injury', 'personal injuries',
            'injury claims', 'accident claims', 'negligence',
            'medical negligence', 'medical malpractice',
            'public liability', 'workers compensation',
            'workplace injury', 'motor vehicle accidents',
            'professional negligence', 'insurance claims'
        ]
    },
    {
        area: 'Corporations Law',
        keywords: [
            'corporations law', 'corporate law',
            'company law', 'companies law',
            'shareholder disputes', 'director disputes',
            'directors duties', 'corporate governance',
            'company disputes', 'corporate disputes'
        ]
    },
    {
        area: 'Costs and Costs Assessments',
        keywords: [
            'costs assessment', 'cost assessments',
            'legal costs', 'lawyer fees', 'solicitor costs',
            'barrister fees', 'costs disputes',
            'taxation of costs', 'party party costs',
            'costs recovery', 'legal fee disputes'
        ]
    },
    {
        area: 'Criminal',
        keywords: [
            'criminal', 'crime', 'criminal law',
            'criminal defence', 'criminal defense',
            'criminal charges', 'prosecution',
            'defence counsel', 'defense counsel',
            'bail applications', 'fraud offences',
            'drug offences', 'assault charges'
        ]
    },
    {
        area: 'Energy and Resources',
        keywords: [
            'energy', 'resources', 'energy law',
            'mining', 'mining law', 'mining disputes',
            'oil and gas', 'natural resources',
            'renewable energy', 'electricity industry',
            'resource projects', 'energy projects'
        ]
    },
    {
        area: 'Environment and Planning',
        keywords: [
            'environment', 'environmental law',
            'planning', 'planning law', 'land use',
            'zoning', 'development approvals',
            'development applications', 'pollution',
            'environmental protection', 'heritage matters',
            'planning disputes', 'environmental disputes'
        ]
    },
    {
        area: 'Equity',
        keywords: [
            'equity', 'equity law', 'trust law',
            'trusts', 'fiduciary duties', 'equitable remedies',
            'breach of trust', 'equitable interests',
            'constructive trusts', 'equitable claims'
        ]
    },
    {
        area: 'Family Law and Guardianship',
        keywords: [
            'family law', 'family', 'guardianship',
            'divorce', 'child custody', 'parenting disputes',
            'parental responsibility', 'family disputes',
            'property settlement', 'spousal maintenance',
            'domestic violence', 'child protection'
        ]
    },
    {
        area: 'Government',
        keywords: [
            'government', 'government law',
            'government disputes', 'government contracts',
            'government agencies', 'public sector',
            'government decisions', 'state government',
            'local government', 'public authority'
        ]
    },
    {
        area: 'Industrial Employment',
        keywords: [
            'industrial employment', 'industrial law',
            'employment', 'employment law',
            'workplace law', 'workplace disputes',
            'industrial relations', 'unfair dismissal',
            'wrongful termination', 'workplace discrimination',
            'employment contracts', 'redundancy',
            'wage disputes', 'employee rights'
        ]
    },
    {
        area: 'International',
        keywords: [
            'international', 'international law',
            'cross border', 'cross-border',
            'international disputes', 'foreign law',
            'international transactions',
            'international arbitration',
            'transnational disputes'
        ]
    },
    {
        area: 'Inquests Inquiries',
        keywords: [
            'inquest', 'inquests', 'inquiry', 'inquiries',
            'coronial', 'coroner', 'coronial inquests',
            'public inquiries', 'investigative hearings',
            'death investigations'
        ]
    },
    {
        area: 'Public Administrative',
        keywords: [
            'public administrative', 'administrative law',
            'public administration', 'public law',
            'judicial review', 'administrative decisions',
            'government decision review', 'statutory decisions',
            'administrative tribunals', 'regulatory decisions'
        ]
    },
    {
        area: 'Sports Law',
        keywords: [
            'sports', 'sport', 'sports law',
            'sporting disputes', 'sports disputes',
            'sports governance', 'athlete disputes',
            'sports contracts', 'sports regulations',
            'anti doping', 'anti-doping'
        ]
    },
    {
        area: 'Tax Revenue',
        keywords: [
            'tax', 'taxation', 'tax law', 'tax revenue',
            'revenue law', 'gst', 'income tax',
            'capital gains tax', 'stamp duty',
            'land tax', 'tax disputes',
            'revenue disputes', 'tax assessments'
        ]
    },
    {
        area: 'Technology and Media Law',
        keywords: [
            'technology', 'technology law', 'media',
            'media law', 'digital law', 'internet law',
            'data protection', 'privacy law',
            'cyber law', 'cybersecurity',
            'intellectual property', 'copyright',
            'defamation', 'broadcasting',
            'digital media', 'online content'
        ]
    }
];


const PRACTICE_AREAS = [
    {
        value: 'Agricultural Law',
        patterns: [
            /\bagricultural law\b/i,
            /\bagriculture\b/i,
            /\bfarming law\b/i,
            /\bfarming\b/i,
            /\bagricultural disputes?\b/i
        ]
    },
    {
        value: 'Alternative Dispute Resolution',
        patterns: [
            /\balternative dispute resolution\b/i,
            /\badr\b/i,
            /\bmediation\b/i,
            /\bmediator\b/i,
            /\barbitration\b/i,
            /\barbitrator\b/i
        ]
    },
    {
        value: 'Appellate',
        patterns: [
            /\bappellate\b/i,
            /\bappeals?\b/i,
            /\bappeal proceedings\b/i
        ]
    },
    {
        value: 'Bankruptcy and Insolvency',
        patterns: [
            /\bbankruptcy and insolvency\b/i,
            /\bbankruptcy\b/i,
            /\binsolvency\b/i,
            /\bliquidation\b/i,
            /\badministration\b/i,
            /\bcreditors? rights?\b/i
        ]
    },
    {
        value: 'Building and Construction',
        patterns: [
            /\bbuilding and construction\b/i,
            /\bbuilding law\b/i,
            /\bconstruction law\b/i,
            /\bconstruction disputes?\b/i,
            /\bbuilding disputes?\b/i,
            /\bbuilding defects?\b/i
        ]
    },
    {
        value: 'Civil Procedure Law',
        patterns: [
            /\bcivil procedure law\b/i,
            /\bcivil procedure\b/i,
            /\bcivil litigation\b/i,
            /\bcourt procedures?\b/i,
            /\bprocedural law\b/i
        ]
    },
    {
        value: 'Commercial',
        patterns: [
            /\bcommercial law\b/i,
            /\bcommercial\b/i,
            /\bbusiness disputes?\b/i,
            /\bcommercial disputes?\b/i,
            /\bcontract disputes?\b/i
        ]
    },
    {
        value: 'Common Law and Personal Injury',
        patterns: [
            /\bcommon law and personal injury\b/i,
            /\bcommon law\b/i,
            /\bpersonal injuries?\b/i,
            /\bnegligence\b/i,
            /\bmedical negligence\b/i,
            /\bpublic liability\b/i,
            /\bworkers compensation\b/i
        ]
    },
    {
        value: 'Corporations Law',
        patterns: [
            /\bcorporations law\b/i,
            /\bcorporate law\b/i,
            /\bcompany law\b/i,
            /\bcorporations\b/i,
            /\bshareholder disputes?\b/i,
            /\bdirectors duties\b/i
        ]
    },
    {
        value: 'Costs and Costs Assessments',
        patterns: [
            /\bcosts and costs assessments?\b/i,
            /\bcosts assessments?\b/i,
            /\bcost assessment\b/i,
            /\blegal costs\b/i,
            /\bcosts disputes?\b/i,
            /\btaxation of costs\b/i
        ]
    },
    {
        value: 'Criminal',
        patterns: [
            /\bcriminal law\b/i,
            /\bcriminal\b/i,
            /\bcrime\b/i,
            /\bcriminal defence\b/i,
            /\bcriminal defense\b/i,
            /\bprosecution\b/i,
            /\bcriminal charges\b/i
        ]
    },
    {
        value: 'Energy and Resources',
        patterns: [
            /\benergy and resources\b/i,
            /\benergy law\b/i,
            /\bresources law\b/i,
            /\bmining law\b/i,
            /\bmining disputes?\b/i,
            /\boil and gas\b/i,
            /\brenewable energy\b/i
        ]
    },
    {
        value: 'Environment and Planning',
        patterns: [
            /\benvironment and planning\b/i,
            /\benvironmental law\b/i,
            /\benvironment law\b/i,
            /\bplanning law\b/i,
            /\bland use\b/i,
            /\bzoning\b/i,
            /\bdevelopment approvals?\b/i
        ]
    },
    {
        value: 'Equity',
        patterns: [
            /\bequity law\b/i,
            /\bequity\b/i,
            /\btrust law\b/i,
            /\bfiduciary duties\b/i,
            /\bequitable remedies\b/i
        ]
    },
    {
        value: 'Family Law and Guardianship',
        patterns: [
            /\bfamily law and guardianship\b/i,
            /\bfamily law\b/i,
            /\bfamily\b/i,
            /\bguardianship\b/i,
            /\bdivorce\b/i,
            /\bchild custody\b/i,
            /\bparenting disputes?\b/i
        ]
    },
    {
        value: 'Government',
        patterns: [
            /\bgovernment law\b/i,
            /\bgovernment\b/i,
            /\bgovernment disputes?\b/i,
            /\bgovernment contracts?\b/i,
            /\bgovernment decision making\b/i
        ]
    },
    {
        value: 'Industrial Employment',
        patterns: [
            /\bindustrial employment\b/i,
            /\bindustrial law\b/i,
            /\bindustrial relations\b/i,
            /\bemployment law\b/i,
            /\bemployment\b/i,
            /\bworkplace relations\b/i,
            /\bunfair dismissal\b/i,
            /\bworkplace disputes?\b/i
        ]
    },
    {
        value: 'International',
        patterns: [
            /\binternational law\b/i,
            /\binternational\b/i,
            /\binternational disputes?\b/i,
            /\bcross border\b/i,
            /\bcross-border\b/i,
            /\binternational arbitration\b/i
        ]
    },
    {
        value: 'Inquests Inquiries',
        patterns: [
            /\binquests? inquiries\b/i,
            /\binquests?\b/i,
            /\binquiries\b/i,
            /\binquiries law\b/i,
            /\bcoronial\b/i,
            /\bcoroner\b/i
        ]
    },
    {
        value: 'Public Administrative',
        patterns: [
            /\bpublic administrative\b/i,
            /\bpublic administration\b/i,
            /\badministrative law\b/i,
            /\bpublic law\b/i,
            /\bjudicial review\b/i,
            /\bgovernment decisions?\b/i
        ]
    },
    {
        value: 'Sports Law',
        patterns: [
            /\bsports law\b/i,
            /\bsport law\b/i,
            /\bsports disputes?\b/i,
            /\bsporting disputes?\b/i,
            /\bsports governance\b/i
        ]
    },
    {
        value: 'Tax Revenue',
        patterns: [
            /\btax revenue\b/i,
            /\btaxation and revenue\b/i,
            /\btax law\b/i,
            /\btaxation\b/i,
            /\btax\b/i,
            /\brevenue law\b/i,
            /\bgst\b/i,
            /\bstamp duty\b/i
        ]
    },
    {
        value: 'Technology and Media Law',
        patterns: [
            /\btechnology and media law\b/i,
            /\btechnology law\b/i,
            /\bmedia law\b/i,
            /\btechnology\b/i,
            /\bdigital law\b/i,
            /\bprivacy law\b/i,
            /\bdata protection\b/i,
            /\bintellectual property\b/i
        ]
    }
];

const GENDER_RULES = [
    {
        value: 'Female',
        patterns: [
            /\bfemale\b/i,
            /\bwoman\b/i,
            /\bwomen\b/i
        ]
    },
    {
        value: 'Male',
        patterns: [
            /\bmale\b/i,
            /\bman\b/i,
            /\bmen\b/i
        ]
    }
];

const QUALIFICATION_RULES = [
    {
        value: 'Advanced Mediator',
        terms: ['advanced mediator', 'advanced mediation'],
        patterns: [
            /\badvanced mediator\b/i,
            /\badvanced mediation\b/i
        ]
    },
    {
        value: 'Nationally Accredited Mediator',
        terms: ['nationally accredited mediator', 'national accreditation', 'nam'],
        patterns: [
            /\bnationally accredited mediator\b/i,
            /\bnational accreditation\b/i,
            /\bnam\b/i
        ]
    },
    {
        value: 'Accredited Mediator',
        terms: ['accredited mediator', 'accredited as mediator'],
        patterns: [
            /\baccredited mediator\b/i,
            /\baccredited as mediator\b/i
        ]
    },
    {
        value: 'Arbitrator',
        terms: ['arbitrator', 'arbitration qualification', 'arbitration'],
        patterns: [
            /\barbitrator\b/i,
            /\barbitration qualification(?:s)?\b/i,
            /\barbitration\b/i
        ]
    },
    {
        value: 'Former Judge',
        terms: ['former judge', 'former judicial officer', 'retired judge'],
        patterns: [
            /\bformer judge\b/i,
            /\bformer judicial officer\b/i,
            /\bretired judge\b/i
        ]
    },
    {
        value: 'Reader',
        terms: ['reader', 'readers', 'current reader'],
        patterns: [
            /\bcurrent readers?\b/i,
            /\breaders?\b/i
        ]
    },
    {
        value: 'Readers Course',
        terms: ['readers course', 'reader course', 'doing the readers course'],
        patterns: [
            /\breaders? course\b/i,
            /\bdoing the readers course\b/i
        ]
    },
    {
        value: 'Junior',
        terms: ['junior'],
        patterns: [
            /\bjunior\b/i
        ]
    },
    {
        value: 'Senior',
        terms: ['senior'],
        patterns: [
            /\bsenior\b/i
        ]
    },
    {
        value: 'Silk',
        terms: ['silk'],
        patterns: [
            /\bsilk\b/i
        ]
    },
    {
        value: 'Mediator',
        terms: ['mediator', 'mediators', 'mediation'],
        patterns: [
            /\bmediators?\b/i,
            /\bmediation\b/i
        ]
    },
    {
        value: 'List Committee',
        terms: ['list committee'],
        patterns: [
            /\blist committee\b/i
        ]
    },
    {
        value: 'Barristers',
        terms: ['barristers'],
        patterns: [
            /\bbarristers\b/i
        ]
    }
];


const PRACTICE_AREA_HIERARCHY = [
    {
        mainArea: 'Agricultural Law',
        subAreas: []
    },
    {
        mainArea: 'Civil Procedure Law',
        subAreas: []
    },
    {
        mainArea: 'Costs and Costs Assessments',
        subAreas: []
    },
    {
        mainArea: 'Alternative Dispute Resolution',
        subAreas: [
            'Arbitration',
            'Expert Determinations',
            'International Commercial Arbitration',
            'Mediations',
            'Neutral Evaluations',
            'Referees'
        ]
    },
    {
        mainArea: 'Appellate',
        subAreas: [
            'Appellate Merits Review',
            'Civil Appeals',
            'Criminal Appeals'
        ]
    },
    {
        mainArea: 'Bankruptcy and Insolvency',
        subAreas: [
            'Bankruptcy and Insolvency',
            'Corporate Insolvency',
            'Public Examinations'
        ]
    },
    {
        mainArea: 'Building and Construction',
        subAreas: [
            'Commercial Building Disputes',
            'Engineering',
            'Residential Building Disputes'
        ]
    },
    {
        mainArea: 'Commercial',
        subAreas: [
            'Banking and Finance',
            'Carriage of Goods',
            'Commercial Appellate',
            'Commercial Class Actions',
            'Competition and Consumer Law',
            'Contractual Disputes',
            'Insurance',
            'Insurance - Public Liability',
            'Insurance and Professional Negligence',
            'Intellectual Property',
            'Professional Liability',
            'Restraint of Trade',
            'Strata and Community Title',
            'Superannuation',
            'Transport Law: Admiralty or Aviation or Maritime'
        ]
    },
    {
        mainArea: 'Common Law and Personal Injury',
        subAreas: [
            'Common Law Appellate',
            'Common Law Class Actions',
            'Dust Diseases',
            'Insurance - Disability Claims',
            'Intentional Torts',
            'Judicial Review - Motor Accidents',
            'Judicial Review: Workers Compensation',
            'Medical Negligence',
            'Motor Vehicles Negligence',
            'National Disability Insurance Scheme',
            'Professional Negligence',
            'Work Injuries',
            'Workers Compensation'
        ]
    },
    {
        mainArea: 'Corporations Law',
        subAreas: [
            'ASIC investigations and Prosecutions',
            'Charities and Not-for-Profits',
            'Directors and Officers Claims',
            'Mergers and Acquisitions',
            'Partnership Disputes',
            'Securities and Investments',
            'Shareholder Disputes'
        ]
    },
    {
        mainArea: 'Criminal',
        subAreas: [
            'Crimes Against the Person',
            'Criminal Appellate',
            'Domestic and Family Violence',
            'Drugs',
            'Environmental and Planning Offences',
            'Extradition',
            'Fraud',
            'Juvenile Justice',
            'Mental Illness',
            'Proceeds of Crime or Money Laundering',
            'Property Offences and Theft or Robbery or Burglary',
            'Sexual Assault',
            'Traffic',
            'Victims of Crime',
            'White Collar and Corporate Crime',
            'Work Health and Safety'
        ]
    },
    {
        mainArea: 'Energy and Resources',
        subAreas: [
            'Energy and Infrastructure'
        ]
    },
    {
        mainArea: 'Environment and Planning',
        subAreas: [
            'Animal Welfare',
            'Civil Enforcement',
            'Compulsory Acquisition of Land and Compensation',
            'Environment and Planning Appellate',
            'Fishery Licenses and Commercial Fisheries',
            'Local Government',
            'Merit Appeals',
            'Mining',
            'Valuation of Land - Rating and Taxing Appeals'
        ]
    },
    {
        mainArea: 'Equity',
        subAreas: [
            'Equity Appellate',
            'Family Provision',
            'Fiduciary Duties',
            'Guardianship and Administration',
            'Powers of Attorney',
            'Real Property',
            'Trusts',
            'Wills and Probate'
        ]
    },
    {
        mainArea: 'Family Law and Guardianship',
        subAreas: [
            'Care and Protection',
            'Family Law and Guardianship Appellate',
            'Parenting Orders',
            'Property'
        ]
    },
    {
        mainArea: 'Government',
        subAreas: [
            'Food Industry Regulation',
            'Gaming Industry Regulation',
            'Industry Regulation'
        ]
    },
    {
        mainArea: 'Industrial Employment',
        subAreas: [
            'Employment Contracts and Restraint of Trade',
            'Industrial Disputes and Statutory Employment Rights',
            'Industrial Employment Appellate',
            'Industrial Employment Discrimination',
            'Public Sector Appeals'
        ]
    },
    {
        mainArea: 'Inquests Inquiries',
        subAreas: [
            'Commissions or Tribunals and Other Inquiries',
            'Coronial Inquests'
        ]
    },
    {
        mainArea: 'International',
        subAreas: [
            'Asia Practice',
            'Choice of Law',
            'Conflict of Laws',
            'International Commercial Arbitration',
            'International Tax',
            'Private International Law'
        ]
    },
    {
        mainArea: 'Public Administrative',
        subAreas: [
            'Civil and Human Rights',
            'Compliance and Investigations',
            'Constitutional Law',
            'Corruption',
            'Customs',
            'Disciplinary Proceedings',
            'Discrimination',
            'Extradition – Public Administrator',
            'Health and Medical',
            'Immigration Law',
            'Judicial Review and Administrative Law',
            'Liquor Licensing',
            'Merits Review',
            'Migration Law',
            'Native Title',
            'Privacy or Freedom of Information',
            'Proceeds of Crime',
            'Public Administrative Appellate',
            'Social Security and Veteran Entitlements'
        ]
    },
    {
        mainArea: 'Sports Law',
        subAreas: [
            'Contracts and Contract Disputes',
            'Disciplinary Tribunals',
            'Doping or Drugs in Sports',
            'Racing Appeals',
            'The Court of Arbitration for Sport'
        ]
    },
    {
        mainArea: 'Tax Revenue',
        subAreas: [
            'Capital Gains Tax',
            'Customs and Excise',
            'Goods and Services Tax',
            'Income Tax',
            'Land Tax',
            'Payroll Tax',
            'Stamp Duty and Other State Taxes',
            'Tax - Superannuation',
            'Tax Prosecutions',
            'Tax Revenue International Tax'
        ]
    },
    {
        mainArea: 'Technology and Media Law',
        subAreas: [
            'Broadcasting',
            'Defamation',
            'eCommerce',
            'Entertainment',
            'Information Technology and Computing',
            'Telecommunications'
        ]
    }
];


export default class AskGreensIntent extends LightningElement {
    question = '';
    intent = null;
    clarificationQuestion = '';

    get hasIntent() {
        return this.intent !== null;
    }

    get intentJson() {
        return this.intent
            ? JSON.stringify(this.intent, null, 2)
            : '';
    }

    handleQuestionChange(event) {
        this.question = event.target.value;
    }

    handleIdentify() {
        this.intent = this.identifyIntent(this.question);
        this.clarificationQuestion =
            this.intent.clarificationQuestion || '';
    }

    handleClear() {
        this.question = '';
        this.intent = null;
        this.clarificationQuestion = '';
    }

    identifyIntent(rawQuestion) {
        const question = this.normalise(rawQuestion);
        const qualificationAnyOf = [];
        const barristerResult = this.identifyBarristerName(rawQuestion);
        const practiceAreas = this.identifyPracticeAreaHierarchy(question);
        const practiceAreaResult = this.identifyPracticeArea(question);
        practiceAreaResult.practiceAreas.forEach(mainArea => {
            const existingArea = practiceAreas.find(
                item => item.mainArea === mainArea
            );

            if (!existingArea) {
                practiceAreas.push({
                    mainArea,
                    subAreas: []
                });
            }
        });

        const genderMatches = this.findMatches(
            question,
            GENDER_RULES
        );
        const yearsFilter = this.identifyYears(question);
        const qualifications = this.findQualificationMatches(question);
        const clarification = this.identifyClarification(question);

        const isBarristerSearch =
                barristerResult.name !== null ||
                barristerResult.suggestedName !== null ||
                barristerResult.requiresClarification;

        const hasPracticeArea = practiceAreas.some( area => area.mainArea || (area.subAreas && area.subAreas.length > 0));

        const hasYearsFilter =
            yearsFilter.minimumYearsAtBar !== null ||
            yearsFilter.maximumYearsAtBar !== null ||
            yearsFilter.exactYearsAtBar !== null;

        const hasRecognizedAttribute =
            barristerResult.name !== null ||
            hasPracticeArea ||
            genderMatches.length > 0 ||
            hasYearsFilter ||
            qualifications.length > 0;
           
        // Only ask for practice-area clarification if the hierarchy
        // did not already identify a valid area or sub-area.
        const needsPracticeAreaClarification =
            practiceAreaResult.requiresClarification &&
            !hasPracticeArea;

        let requiresClarification = false;
        let finalClarificationQuestion = null;

        if (barristerResult.requiresClarification) {
            requiresClarification = true;
            finalClarificationQuestion =
                barristerResult.clarificationQuestion;

        } else if (needsPracticeAreaClarification) {
            requiresClarification = true;
            finalClarificationQuestion =
                practiceAreaResult.clarificationQuestion;

        } else if (clarification !== null) {
            requiresClarification = true;
            finalClarificationQuestion = clarification;

        } else if (!hasRecognizedAttribute) {
            // No supported search attribute was identified.
            requiresClarification = true;
            finalClarificationQuestion = GREENS_LIST_HELP_MESSAGE;
        }

        return {
            intent: isBarristerSearch
                ? 'BARRISTER_SEARCH'
                : 'LIST_SEARCH',

            operator: 'AND',

            filters: {
                barristerName: barristerResult.name,
                suggestedBarristerName: null,
                profileUrl: barristerResult.profileUrl,

                practiceAreas: practiceAreas,

                gender: genderMatches.length === 1
                    ? genderMatches[0]
                    : null,

                minimumYearsAtBar: yearsFilter.minimumYearsAtBar,
                minimumYearsExclusive: yearsFilter.minimumYearsExclusive,
                maximumYearsAtBar: yearsFilter.maximumYearsAtBar,
                maximumYearsExclusive: yearsFilter.maximumYearsExclusive,
                exactYearsAtBar: yearsFilter.exactYearsAtBar,
                qualifications,
                qualificationAnyOf
            },

            requiresClarification,
            clarificationQuestion: finalClarificationQuestion
        };
    }

    normalise(value) {
        return (value || '')
            .toLowerCase()
            .replace(/[’‘]/g, "'")
            .replace(/&/g, ' and ')
            .replace(/[^\w\s'+-]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    findMatches(question, rules) {
        return rules
            .filter((rule) =>
                rule.patterns.some((pattern) =>
                    pattern.test(question)
                )
            )
            .map((rule) => rule.value);
    }

    
    
    identifyYears(question) {
        const q = this.normalise(question);
        let match;

        const result = {
            minimumYearsAtBar: null,
            minimumYearsExclusive: false,
            maximumYearsAtBar: null,
            maximumYearsExclusive: false,
            exactYearsAtBar: null
        };

        // Supports optional wording after the number:
        // "10 years of experience"
        // "10 years at the Bar"
        // "10 years relevant experience"
        const yearSuffix =
            String.raw`\s*(?:years?|yrs?)(?:\s+(?:of\s+)?(?:relevant\s+)?(?:legal\s+)?experience|\s+at\s+the\s+bar)?`;

        // 1. Between X and Y years
        match = q.match(
            /\bbetween\s+(\d+)\s+(?:and|to|-)\s+(\d+)\s*(?:years?|yrs?)\b/i
        );

        if (match) {
            result.minimumYearsAtBar = Number(match[1]);
            result.maximumYearsAtBar = Number(match[2]);
            return result;
        }

        // 2. More than / over / greater than X years
        // Strictly greater than X
        match = q.match(
            new RegExp(
                String.raw`\b(?:more\s+than|over|greater\s+than|above|exceeding|beyond|in\s+excess\s+of)\s+(\d+)${yearSuffix}`,
                'i'
            )
        );

        if (match) {
            result.minimumYearsAtBar = Number(match[1]);
            result.minimumYearsExclusive = true;
            return result;
        }

        // 3. Less than / under / below X years
        // Strictly less than X
        match = q.match(
            new RegExp(
                String.raw`\b(?:less\s+than|fewer\s+than|under|below)\s+(\d+)${yearSuffix}`,
                'i'
            )
        );

        if (match) {
            result.maximumYearsAtBar = Number(match[1]);
            result.maximumYearsExclusive = true;
            return result;
        }

        // 4. At least / minimum / no less than X years
        // Greater than or equal to X
        match = q.match(
            new RegExp(
                String.raw`\b(?:at\s+least|minimum(?:\s+of)?|no\s+less\s+than|not\s+less\s+than|greater\s+than\s+or\s+equal\s+to|at\s+minimum)\s+(\d+)${yearSuffix}`,
                'i'
            )
        );

        if (match) {
            result.minimumYearsAtBar = Number(match[1]);
            return result;
        }

        // 5. Up to / no more than / at most X years
        // Less than or equal to X
        match = q.match(
            new RegExp(
                String.raw`\b(?:up\s+to|no\s+more\s+than|not\s+more\s+than|at\s+most|maximum(?:\s+of)?|less\s+than\s+or\s+equal\s+to)\s+(\d+)${yearSuffix}`,
                'i'
            )
        );

        if (match) {
            result.maximumYearsAtBar = Number(match[1]);
            return result;
        }

        // 6. X years or more / X years and above
        match = q.match(
            /\b(\d+)\s*(?:years?|yrs?)\s+(?:or\s+more|and\s+above|or\s+above|minimum|at\s+least)\b/i
        );

        if (match) {
            result.minimumYearsAtBar = Number(match[1]);
            return result;
        }

        // 7. X years or less / X years maximum
        match = q.match(
            /\b(\d+)\s*(?:years?|yrs?)\s+(?:or\s+less|or\s+below|and\s+below|maximum|at\s+most)\b/i
        );

        if (match) {
            result.maximumYearsAtBar = Number(match[1]);
            return result;
        }

        // 8. X+ years
        match = q.match(
            /\b(\d+)\s*\+\s*(?:years?|yrs?)\b/i
        );

        if (match) {
            result.minimumYearsAtBar = Number(match[1]);
            return result;
        }

        // 9. X or more years
        match = q.match(
            /\b(\d+)\s+or\s+more\s+(?:years?|yrs?)\b/i
        );

        if (match) {
            result.minimumYearsAtBar = Number(match[1]);
            return result;
        }

        // 10. X or less years
        match = q.match(
            /\b(\d+)\s+or\s+less\s+(?:years?|yrs?)\b/i
        );

        if (match) {
            result.maximumYearsAtBar = Number(match[1]);
            return result;
        }

        // 11. Exactly / equal to / precisely X years
        match = q.match(
            new RegExp(
                String.raw`\b(?:exactly|equal\s+to|equals?|precisely|precise(?:ly)?|just)\s+(\d+)${yearSuffix}`,
                'i'
            )
        );

        if (match) {
            const years = Number(match[1]);

            result.minimumYearsAtBar = years;
            result.maximumYearsAtBar = years;
            result.exactYearsAtBar = years;

            return result;
        }

        // 12. Direct experience wording:
        // "having experience of 10 years"
        // "having 10 years of experience"
        // "with 10 years experience"
        // "experience of 10 years"
        // "10 years of experience"
        // "10 years at the Bar"
        match = q.match(
            new RegExp(
                String.raw`\b(?:(?:having|has|have|with|possessing)\s+(?:(?:an?\s+)?experience\s+of\s+)?|experience\s+(?:of|with)\s+)?(\d+)${yearSuffix}`,
                'i'
            )
        );

        if (match) {
            const years = Number(match[1]);

            result.minimumYearsAtBar = years;
            result.maximumYearsAtBar = years;
            result.exactYearsAtBar = years;

            return result;
        }

        return result;
    }



    identifyClarification(question) {
        if (
            /\bfamily\b/i.test(question) &&
            !/\bfamily law\b/i.test(question)
        ) {
            return 'Did you mean Family Law and Guardianship as an area of practice?';
        }

        if (
            /\btax\b/i.test(question) &&
            !/\b(?:tax law|taxation|taxation law)\b/i.test(question)
        ) {
            return 'Did you mean Taxation and Revenue Law as an area of practice?';
        }

        if (
            /\bsenior\b/i.test(question) &&
            !/\b(?:senior counsel|experienced junior)\b/i.test(question)
        ) {
            return 'Do you mean Senior Counsel or an experienced junior barrister?';
        }

        return null;
    }


   
   
        identifyBarristerName(rawQuestion) {
        const question = this.normalise(rawQuestion);
        const extracted = this.extractNameCandidate(question);

        if (!extracted.candidate) {
            return {
                name: null,
                suggestedName: null,
                profileUrl: null,
                requiresClarification: false,
                clarificationQuestion: null,
                matchType: null
            };
        }

        if (extracted.multipleMatches.length > 1) {
            return {
                name: null,
                suggestedName: null,
                profileUrl: null,
                requiresClarification: true,
                clarificationQuestion:
                    'I found multiple barristers: ' +
                    extracted.multipleMatches.join(', ') +
                    '. Which barrister are you referring to?',
                matchType: 'AMBIGUOUS'
            };
        }

        const candidate = extracted.candidate;

        // Exact match
        const exactMatch = BARRISTER_NAMES.find(item =>
            this.normalise(item.name) === this.normalise(candidate)
        );

        if (exactMatch) {
            return {
                name: exactMatch.name,
                suggestedName: null,
                profileUrl: exactMatch.profileUrl,
                requiresClarification: false,
                clarificationQuestion: null,
                matchType: 'EXACT'
            };
        }

        // Fuzzy match
        const possibleMatches = BARRISTER_NAMES
            .map(item => ({
                ...item,
                score: this.getNameMatchScore(candidate, item.name)
            }))
            .filter(item => item.score >= 0.65)
            .sort((a, b) => b.score - a.score);

        if (possibleMatches.length) {
            const bestScore = possibleMatches[0].score;

            const bestMatches = possibleMatches.filter(
                item => item.score === bestScore
            );

            if (bestMatches.length === 1) {
                return {
                    name: null,
                    suggestedName: bestMatches[0].name,
                    profileUrl: null,
                    requiresClarification: true,
                    clarificationQuestion:
                        `Did you mean ${bestMatches[0].name}? Please confirm.`,
                    matchType: 'SUGGESTED'
                };
            }

            return {
                name: null,
                suggestedName: null,
                profileUrl: null,
                requiresClarification: true,
                clarificationQuestion:
                    'Which barrister did you mean: ' +
                    bestMatches.map(item => item.name).join(', ') + '?',
                matchType: 'AMBIGUOUS'
            };
        }

        return {
            name: null,
            suggestedName: null,
            profileUrl: null,
            requiresClarification: true,
            clarificationQuestion:
                `I couldn't find a barrister matching "${candidate}". ` +
                'Could you please provide the accurate barrister name?',
            matchType: 'NOT_FOUND'
        };
    }


   extractNameCandidate(question) {
        // First check whether any complete known name exists
        const exactMatches = BARRISTER_NAMES.filter(item =>
            new RegExp(
                `\\b${this.normalise(item.name).replace(
                    /[.*+?^${}()|[\]\\]/g,
                    '\\$&'
                )}\\b`,
                'i'
            ).test(question)
        );

        if (exactMatches.length) {
            return {
                candidate: exactMatches[0].name,
                exact: true,
                multipleMatches: exactMatches.length > 1
                    ? exactMatches.map(item => item.name)
                    : []
            };
        }

        // Only extract a possible name when the prompt
        // contains a person-name context.
        const patterns = [
            /\bbarrister\s+([a-z]+(?:\s+[a-z]+){0,3})\b/i,
            /\bnamed\s+([a-z]+(?:\s+[a-z]+){0,3})\b/i,
            /\bcalled\s+([a-z]+(?:\s+[a-z]+){0,3})\b/i,
            /\bname is\s+([a-z]+(?:\s+[a-z]+){0,3})\b/i,
            /\b(?:find|search for|show me|looking for)\s+(?:the\s+)?([a-z]+(?:\s+[a-z]+){0,2})\b/i,
            /\bis\s+([a-z]+(?:\s+[a-z]+){1,3})\s+(?:a|an|the)\b/i,
            /\babout\s+([a-z]+(?:\s+[a-z]+){1,3})\b/i
        ];

        const ignoredWords = new Set([
            'the', 'former', 'judge', 'female', 'male',
            'criminal', 'family', 'commercial', 'taxation',
            'construction', 'employment', 'industrial',
            'environment', 'planning', 'experienced',
            'senior', 'junior', 'mediator', 'arbitrator',
            'reader', 'readers', 'expert', 'experts',
            'specialist', 'specialists', 'law', 'barrister',
            'barristers', 'with', 'who', 'me', 'a', 'an'
        ]);

        for (const pattern of patterns) {
            const match = question.match(pattern);

            if (!match) continue;

            const words = match[1].trim().split(/\s+/);

            if (words.some(word => ignoredWords.has(word))) {
                continue;
            }

            return {
                candidate: match[1].trim(),
                exact: false,
                multipleMatches: []
            };
        }

        return {
            candidate: null,
            exact: false,
            multipleMatches: []
        };
    }

    
    getNameMatchScore(candidate, fullName) {
        const candidateWords = candidate.split(/\s+/);
        const nameWords = this.normalise(fullName).split(/\s+/);

        if (candidateWords.length > nameWords.length) {
            return 0;
        }

        let totalScore = 0;

        for (let i = 0; i < candidateWords.length; i++) {
            const word = candidateWords[i];

            // A single first name can match multiple barristers
            const targetWords = candidateWords.length === 1
                ? nameWords
                : [nameWords[i]];

            const scores = targetWords.map(target => {
                if (word === target) return 1;

                // Partial name: John sm -> John Smith
                if (
                    word.length >= 2 &&
                    target.startsWith(word)
                ) {
                    return 0.90;
                }

                // Spelling correction: Jhon -> John
                const distance = this.levenshteinDistance(
                    word,
                    target
                );

                const maxLength = Math.max(
                    word.length,
                    target.length
                );

                const similarity = 1 - distance / maxLength;

                return distance <= 2 &&
                    similarity >= 0.65
                    ? similarity
                    : 0;
            });

            const bestScore = Math.max(...scores);

            if (bestScore === 0) return 0;

            totalScore += bestScore;
        }

        return totalScore / candidateWords.length;
    }

    levenshteinDistance(a, b) {
        const matrix = Array.from(
            { length: a.length + 1 },
            () => []
        );

        for (let i = 0; i <= a.length; i++) {
            matrix[i][0] = i;
        }

        for (let j = 0; j <= b.length; j++) {
            matrix[0][j] = j;
        }

        for (let i = 1; i <= a.length; i++) {
            for (let j = 1; j <= b.length; j++) {
                const cost = a[i - 1] === b[j - 1] ? 0 : 1;

                matrix[i][j] = Math.min(
                    matrix[i - 1][j] + 1,
                    matrix[i][j - 1] + 1,
                    matrix[i - 1][j - 1] + cost
                );
            }
        }

        return matrix[a.length][b.length];
    }



   
   
    identifyPracticeArea(question) {
        const normalisedQuestion = this.normalise(question);

        // Step 1: Check official practice-area patterns
        const directMatches = this.findMatches(
            normalisedQuestion,
            PRACTICE_AREAS
        );

        if (directMatches.length > 0) {
            return {
                practiceAreas: [...new Set(directMatches)],
                requiresClarification: false,
                clarificationQuestion: null
            };
        }

        // Step 2: Check alternative keywords
        const keywordMatches = PRACTICE_AREA_KEYWORDS
            .filter(item =>
                item.keywords.some(keyword => {
                    const normalisedKeyword = this.normalise(keyword);

                    const escapedKeyword = normalisedKeyword.replace(
                        /[.*+?^${}()|[\]\\]/g,
                        '\\$&'
                    );

                    return new RegExp(
                        `\\b${escapedKeyword}\\b`,
                        'i'
                    ).test(normalisedQuestion);
                })
            )
            .map(item => item.area);

        if (keywordMatches.length > 0) {
            return {
                practiceAreas: [...new Set(keywordMatches)],
                requiresClarification: false,
                clarificationQuestion: null
            };
        }

        // Step 3: Unknown practice-area candidate
        const candidate = this.extractPracticeAreaCandidate(
            normalisedQuestion
        );

        if (!candidate) {
            return {
                practiceAreas: [],
                requiresClarification: false,
                clarificationQuestion: null
            };
        }

        // Step 4: Fuzzy matching for spelling mistakes
        const allAreas = PRACTICE_AREAS.map(area => area.value);

        const fuzzyMatches = allAreas
            .map(area => ({
                area,
                score: this.getPracticeAreaScore(candidate, area)
            }))
            .sort((a, b) => b.score - a.score);

        const bestMatch = fuzzyMatches[0];
        const secondBestMatch = fuzzyMatches[1];

        // Accept only a strong and reasonably unambiguous match
        if (
            bestMatch &&
            bestMatch.score >= 0.80 &&
            (
                !secondBestMatch ||
                bestMatch.score - secondBestMatch.score >= 0.05
            )
        ) {
            return {
                practiceAreas: [bestMatch.area],
                requiresClarification: false,
                clarificationQuestion: null
            };
        }

        // Step 5: Unknown practice-area candidate

        return {
            practiceAreas: [],
            requiresClarification: true,
            clarificationQuestion:
                `I couldn't identify "${candidate}" as a supported practice area.\n\n` +
                'Please select from the following available practice areas:\n\n' +
                allAreas.map((area, index) =>
                    `${index + 1}. ${area}`
                ).join('\n')
        };
    }
   


   extractPracticeAreaCandidate(question) {
        const patterns = [
            // Find me an agricultural law expert barrister
            /\b(?:find|show|get|search for|need|looking for|recommend)\s+(?:me\s+)?(?:a|an|the)?\s*(.+?)\s+(?:expert|specialist|barrister|lawyer)s?\b/i,

            // Barrister specialising in agricultural law
            /\b(?:barrister|lawyer)s?\s+(?:who\s+)?(?:speciali[sz]e(?:s|d)?\s+in|handle(?:s)?|deal(?:s)?\s+with|work(?:s)?\s+in|practice(?:s)?\s+in)\s+(.+?)(?=\s+\b(?:with|who|having|and|for|under|over)\b|$)/i,

            // Expertise in agricultural law
            /\b(?:expertise|experience|speciali[sz]ation)\s+(?:in|with)\s+(.+?)(?=\s+\b(?:with|who|having|and|for|under|over)\b|$)/i,

            // Practice area of agricultural law
            /\b(?:practice area|area of practice)\s+(?:of|in|is)?\s*(.+?)(?=\s+\b(?:with|who|having|and|for|under|over)\b|$)/i,

            // Barristers dealing with agricultural law
            /\b(?:dealing with|handling|working on|representing clients in|involved in)\s+(.+?)(?=\s+\b(?:with|who|having|and|for|under|over)\b|$)/i,

            // Agricultural law cases or matters
            /\b(.+?)\s+(?:cases|matters|disputes|litigation|issues|claims)\b/i
        ];

        for (const pattern of patterns) {
            const match = question.match(pattern);

            if (!match || !match[1]) {
                continue;
            }

            let candidate = match[1]
                .trim()
                .replace(/^(?:a|an|the|some)\s+/i, '')
                .replace(/\s+/g, ' ');

            if (candidate.length > 2) {
                return candidate;
            }
        }

        return null;
    }



    getPracticeAreaScore(candidate, practiceArea) {
        const candidateWords = this.normalise(candidate)
            .split(/\s+/);

        const areaWords = this.normalise(practiceArea)
            .split(/\s+/);

        const scores = candidateWords.map(word => {
            const matches = areaWords.map(target => {
                if (word === target) return 1;

                if (target.startsWith(word) && word.length >= 3) {
                    return 0.9;
                }

                const distance = this.levenshteinDistance(
                    word,
                    target
                );

                return 1 - distance /
                    Math.max(word.length, target.length);
            });

            return Math.max(...matches);
        });

        return scores.reduce((sum, score) => sum + score, 0) /
            scores.length;
    }


   
    identifyPracticeAreaHierarchy(question) {
        const normalizedQuestion = this.normalise(question);
        const matchedAreas = new Map();

        // Step 1: Exact sub-area matching only
        PRACTICE_AREA_HIERARCHY.forEach(area => {
            area.subAreas.forEach(subArea => {
                const normalizedSubArea = this.normalise(subArea);

                const escapedSubArea = normalizedSubArea.replace(
                    /[.*+?^${}()|[\]\\]/g,
                    '\\$&'
                );

                const regex = new RegExp(
                    `\\b${escapedSubArea}\\b`,
                    'i'
                );

                if (regex.test(normalizedQuestion)) {
                    if (!matchedAreas.has(area.mainArea)) {
                        matchedAreas.set(area.mainArea, new Set());
                    }

                    matchedAreas.get(area.mainArea).add(subArea);
                }
            });
        });

        // Step 2: Exact main-area matching
        const mainAreaMatches = this.findMatches(
            normalizedQuestion,
            PRACTICE_AREAS
        );

        mainAreaMatches.forEach(mainArea => {
            if (!matchedAreas.has(mainArea)) {
                matchedAreas.set(mainArea, new Set());
            }
        });

        // Step 3: Return hierarchy
        return Array.from(matchedAreas.entries()).map(
            ([mainArea, subAreas]) => ({
                mainArea,
                subAreas: [...subAreas]
            })
        );
    }



    isPracticeAreaTypoMatch(inputWord, targetWord) {
        const input = this.normalise(inputWord);
        const target = this.normalise(targetWord);

        if (input === target) {
            return false;
        }

        // Ignore short words to prevent incorrect matches.
        if (input.length < 5 || target.length < 5) {
            return false;
        }

        const distance = this.levenshteinDistance(input, target);

        const maxLength = Math.max(input.length, target.length);

        const similarity = 1 - distance / maxLength;

        // Allow up to 1 typo for shorter words
        // and up to 2 typos for longer words.
        const allowedDistance = maxLength >= 7 ? 2 : 1;

        return distance <= allowedDistance &&
            similarity >= 0.70;
    }

    findQualificationMatches(question) {
        const normalizedQuestion = this.normalise(question);
        const questionWords = normalizedQuestion.split(/\s+/);

        const matches = [];

        QUALIFICATION_RULES.forEach(rule => {
            // First try exact matching
            const exactMatch = rule.patterns.some(pattern =>
                pattern.test(normalizedQuestion)
            );

            if (exactMatch) {
                matches.push(rule.value);
                return;
            }

            // Then allow small spelling mistakes
            const fuzzyMatch = rule.terms.some(term => {
                const termWords = this.normalise(term).split(/\s+/);

                for (
                    let i = 0;
                    i <= questionWords.length - termWords.length;
                    i++
                ) {
                    const candidateWords = questionWords.slice(
                        i,
                        i + termWords.length
                    );

                    const allWordsMatch = termWords.every(
                        (target, index) => {
                            const candidate = candidateWords[index];

                            if (candidate === target) {
                                return true;
                            }

                            const distance = this.levenshteinDistance(
                                candidate,
                                target
                            );

                            const allowedDistance =
                                target.length <= 5 ? 1 : 2;

                            const similarity =
                                1 - distance /
                                Math.max(candidate.length, target.length);

                            return distance <= allowedDistance &&
                                similarity >= 0.75;
                        }
                    );

                    if (allWordsMatch) {
                        return true;
                    }
                }

                return false;
            });

            if (fuzzyMatch) {
                matches.push(rule.value);
            }
        });

        return [...new Set(matches)];
    }







}