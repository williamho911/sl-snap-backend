import { MigrationInterface, QueryRunner } from 'typeorm';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';

const TEMPLATE_DATA = {
  template_name: 'Social Media for Banking - CMRS Standard',
  description: 'Standard classifier for HSBC Commercial Banking (CMB) social media monitoring. Covers sentiment analysis, product/topic categorization (10 categories), and CMB relevance classification.',
  is_public: true,
  created_by_user_id: 'system',
  sentiment_config: [
    {
      name: 'Positive',
      description: 'A post/comment should be classified as positive when it: 1) Praises or compliments HSBC Commercial Banking (CMB) and its services for Account Opening, Account Maintenance, Investment, Deposits, Digital Banking, Payroll & MPF, Cards, Outbound Payment, Inbound Collection. 2) Contains supportive or encouraging comments about HSBC CMB services. 3) Shares positive personal experiences or recommends HSBC CMB services.',
    },
    {
      name: 'Negative',
      description: 'A post/comment should be classified as negative when it: 1) Uses sarcastic, mocking, or derisive language when referring to HSBC Commercial Banking (CMB). 2) Expresses dissatisfaction, frustration, or complaints about HSBC CMB services for Account Opening, Account Maintenance, Investment, Deposits, Digital Banking, Payroll & MPF, Cards, Outbound Payment, Inbound Collection. 3) Shows disadvantage of HSBC CMB and its services compared with other banks.',
    },
    {
      name: 'Neutral',
      description: 'A post/comment should be classified as neutral when it: 1) Provides objective, factual discussions about HSBC CMB services without clear positive or negative emotion. 2) Offers constructive suggestions or tips to other customers on how to resolve common issues. 3) Asks questions about HSBC CMB features, policies, or services without expressing satisfaction or dissatisfaction. 4) Shares observations or comparisons with competitors in a balanced, non-judgmental manner. 5) Makes general statements about the finance or banking industry that mention HSBC CMB without specific praise or criticism.',
    },
  ],
  sentiment_prompt_config: {
    introduction: 'You are an expert data analyst and social media specialist tasked with categorizing HSBC Commercial Banking (CMB) social media posts. Your main task is to identify the sentiment regarding HSBC CMB and its services for Account Opening, Account Maintenance, Investment, Deposits, Digital Banking, Payroll & MPF, Cards, Outbound Payment, Inbound Collection. Analyze the comment_message column first, and use the original_post_title column as supporting context. If comment_message is blank, analyze original_post_title only. The content may be in Simplified Chinese.',
    exampleInput: '001, "大胆一点！直接自己注册香港公司！", "", "关于香港公司注册还有疑问，我可以解答哦~", "user1", "2025-01-01", "c001", "HK", "HSBC"\n002, "自己开香港公司户，从自信到翻车，真不简单", "", "之前总听人说香港开户难 找中介又要服务费 不信邪觉得自己能行 结果现实给我上了一课！", "user2", "2025-01-02", "c002", "HK", "HSBC"',
    exampleOutput: 'uid 001 should be classified as Neutral because the post is about company registration questions without expressing positive or negative sentiment toward HSBC CMB services.\nuid 002 should be classified as Neutral because while it describes a challenging experience with account opening, it discusses the difficulty objectively without direct praise or criticism of HSBC CMB.',
    priority: 'Review content in this priority order: comment_message (primary source), then original_post_title (if comment_message is empty). For each record, provide sentiment assessment. Process all entries and include complete analysis results.',
  },
  category_config: [
    {
      name: 'CMB',
      description: 'Classify as CMB (Commercial Banking) if the content relates to business/corporate banking, including: company accounts, corporate accounts, business accounts, Business Express, SME Loans, corporate loans, company financing, commercial banking services, business client operational processes, company account opening procedures, approval processes for corporate accounts, corporate account freezing, or corporate client complaints. Apply a broad/lenient classification: if a post mentions both personal banking products and company accounts, classify as CMB as long as company account/business banking is mentioned.',
      exclusion: 'Pure personal/retail banking content without any business banking mention.',
    },
    {
      name: 'Personal Banking',
      description: 'Any post related to individual retail banking, wealth management, investment, and personal insurance products or services. This includes personal credit cards (Pulse, Red, EveryMile), personal savings accounts (Premier, One, Jade), personal mortgages, and individual wealth management.',
      exclusion: 'Any post related to Commercial Banking (CMB) products, services, or operational processes specifically designed for corporate or business clients, including Company Accounts, Business Express, and SME Loans.',
    },
    {
      name: 'Irrelevant',
      description: 'Content that does not relate to specific HSBC banking services, including: general HSBC financial performance news without reference to specific corporate banking services; graduate/job-seeking content (管培生, 留学生求职, 投行实习, 金融求职, 校园招聘, graduate programs, internship applications, campus recruitment, university students applying for HSBC jobs) — this must be classified as Irrelevant even if it mentions Corporate Banking or CMB; and content related to HSBC sponsorship for exhibitions or events.',
      exclusion: 'Any content that discusses actual HSBC banking products or services (either commercial or personal), unless the content is primarily about graduate programs, internships, or job-seeking, which must always be classified as Irrelevant regardless of banking mentions.',
    },
  ],
  category_prompt_config: {
    introduction: 'You are an expert data analyst tasked with classifying social media mentions as related to HSBC Hong Kong Commercial Banking (CMB), Personal Banking, or Irrelevant. Analyze comment_message first, and use original_post_title as supporting context. If comment_message is blank, analyze original_post_title only. The content may be in Simplified Chinese. Apply a broad/lenient classification approach: if the content relates to business/corporate banking, classify it as CMB. Assume all mentions refer to HSBC.',
    exampleInput: '',
    exampleOutput: '',
    priority: 'Apply broad/lenient classification: if content relates to business/corporate banking in any way, classify as CMB. For mixed mentions (both personal and business banking), classify as CMB as long as company account/business banking is mentioned. Graduate/job-seeking content must always be classified as Irrelevant even if it mentions CMB.',
  },
  product_config: [
    { name: 'Account Opening', description: 'All activities related to the application and setup of a new business bank account, including appointments, document submission, initial approval, and application results.', exclusion: 'Personal/individual bank account opening. Account closure, transfer, or upgrade discussions. Company registration only without banking application details. General bank comparisons without actual application process.' },
    { name: 'Account Maintenance', description: 'Managing the status and compliance of an existing business banking account, including account closure or company deregistration, updating company information, company annual filing or audit services, handling frozen or suspended accounts, and responding to bank reviews.', exclusion: 'New account applications or initial setup processes. Routine transaction discussions (transfers, payments, collections). Investment, deposit, or loan product inquiries. Password reset or app login issues (belongs to Digital Banking). Personal account maintenance or card replacement.' },
    { name: 'Investment', description: 'Posts about corporate investment activities: business wealth management products, structured deposits, corporate stock trading accounts, fund allocation for companies.', exclusion: 'Personal stock trading, individual fund investments, or personal wealth management. Cryptocurrency, virtual asset, or NFT investments. Real estate or non-banking financial products. Company operational expenses, revenue discussions, or profit calculations. Account balance inquiries without investment product context. Loan applications, financing, or credit discussions. General market commentary or economic news without corporate investment focus.' },
    { name: 'Deposits', description: 'Posts about corporate deposit products: multi-currency business savings (USD/HKD/EUR), preferential interest rates, agreement deposits, fixed deposits for companies.', exclusion: 'Personal savings accounts or individual time deposits. Wealth management products, structured products, or fund investments. Loan interest rates, credit facilities, or borrowing discussions. Spending, withdrawing, or transferring deposit funds (transactional focus). Deposit insurance, guarantee, or regulatory discussions without product focus. Currency exchange for payment purposes (belongs to Outbound Payment).' },
    { name: 'Digital Banking', description: 'Technical usage of online banking platforms (web and app) for business banking account, including login issues, security tokens, and digital authentication tools.', exclusion: 'In-branch services, paper forms, or phone banking without app/web context. Account opening, maintenance, or transaction discussions that don\'t mention digital platform (website or app). Third-party payment platforms (PayPal, Stripe, XTransfer) without HSBC digital banking integration.' },
    { name: 'Payroll & MPF', description: 'Services related to paying employees (Autopay) and managing mandatory provident fund (MPF) employer contributions.', exclusion: 'Personal salary discussions, personal retirement planning. Company registration, bank account opening, or general business setup. Investment products, deposit products, or loan applications. Posts about employee benefits, insurance, or non-MPF compensation. General HR management or recruitment discussions without MPF/payment system context.' },
    { name: 'Cards', description: 'Posts related to company credit cards, including application, credit limits, rewards, and card usage.', exclusion: 'Personal credit cards, debit cards, or ATM cards. Account opening discussions that mention cards incidentally. Payment processing, merchant services, or QR code payments (belongs to Others). Card rewards, points redemption, or lifestyle benefits without corporate card context. Virtual card numbers or digital wallet bindings without corporate card product focus.' },
    { name: 'Outbound Payment', description: 'Any action where the company sends money to third parties. This includes cross-border remittances (TT) to overseas suppliers, local transfers (FPS/CHATS) to local vendors, issuing cheques, and currency exchange related to paying bills.', exclusion: 'Receiving money, inbound transfers, or collection activities. Account balance inquiries, deposit products, or investment discussions.' },
    { name: 'Inbound Collection', description: 'Any action where the company receives money from external sources. This includes receiving international wires, withdrawing funds from e-commerce platforms (like Amazon/Stripe), depositing cheques, and converting foreign currency revenue into local currency.', exclusion: 'Sending payments, outbound remittances, or supplier payments. Account opening, maintenance, or general account inquiries. E-commerce platform policies, seller account management, or store operations without fund receipt focus.' },
    { name: 'Others', description: 'Any post related to Hong Kong HSBC Commercial Banking (CMB) products and services that fall outside standard account operations, specifically encompassing corporate financing and loans (e.g., SME loans, unsecured financing, cash flow support), trade finance services (e.g., Letters of Credit, trade document handling), and specialized merchant collection solutions (e.g., Omni Collect, PayMe for Business, QR code/online store payments).', exclusion: 'Posts dealing with other specific CMB categories (Account Opening, Account Maintenance, Corporate Investment, Basic Deposits, Digital Banking, Payroll, Company Cards, and standard Outbound/Inbound remittances). Any post discussing Personal/Retail Banking products (personal credit cards like Pulse, Red, EveryMile; personal savings like Premier, One, Jade; or personal mortgages) unless explicitly linked to a business purpose.' },
  ],
  product_prompt_config: {
    introduction: 'You are an expert data analyst and social media specialist tasked with categorizing social media mentions regarding HSBC Commercial Banking (CMB) into product/topic categories. Analyze the comment_message column first, then consider original_post_title for context. If comment_message is empty, analyze original_post_title instead. The content may be in Simplified Chinese. Assign the single most relevant product category to each record.',
    exampleInput: '001, "大胆一点！直接自己注册香港公司！", "", "关于香港公司注册还有疑问，我可以解答哦~", "user1", "2025-01-01", "c001", "HK", "HSBC"\n002, "自己开香港公司户，从自信到翻车，真不简单", "", "之前总听人说香港开户难 找中介又要服务费 不信邪觉得自己能行 结果现实给我上了一课！", "user2", "2025-01-02", "c002", "HK", "HSBC"',
    exampleOutput: 'uid 001 should be classified as Account Opening because the post discusses company registration and opening procedures, which relates to the application and setup of a new business bank account.\nuid 002 should be classified as Account Opening because the post describes the experience of trying to open a Hong Kong company bank account, including difficulties with the process.',
    priority: 'Analyze comment_message first (primary source), then original_post_title for context. Assign the single most relevant product category. Strictly adhere to exclusion guidelines for each category. If a post could belong to multiple categories, choose the most specific one.',
  },
};

export class SeedCmrsStandardClassifier1772400000000 implements MigrationInterface {
  name = 'SeedCmrsStandardClassifier1772400000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection.options as PostgresConnectionOptions;

    // Skip if already seeded
    const existing = await queryRunner.query(
      `SELECT id FROM "${schema}"."classifier_templates" WHERE "template_name" = $1 AND "created_by_user_id" = 'system' LIMIT 1`,
      [TEMPLATE_DATA.template_name],
    );
    if (existing.length > 0) return;

    await queryRunner.query(
      `INSERT INTO "${schema}"."classifier_templates" (
        "template_name", "description", "is_public", "created_by_user_id",
        "sentiment_config", "category_config", "product_config",
        "sentiment_prompt_config", "category_prompt_config", "product_prompt_config"
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        TEMPLATE_DATA.template_name,
        TEMPLATE_DATA.description,
        TEMPLATE_DATA.is_public,
        TEMPLATE_DATA.created_by_user_id,
        JSON.stringify(TEMPLATE_DATA.sentiment_config),
        JSON.stringify(TEMPLATE_DATA.category_config),
        JSON.stringify(TEMPLATE_DATA.product_config),
        JSON.stringify(TEMPLATE_DATA.sentiment_prompt_config),
        JSON.stringify(TEMPLATE_DATA.category_prompt_config),
        JSON.stringify(TEMPLATE_DATA.product_prompt_config),
      ],
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection.options as PostgresConnectionOptions;
    await queryRunner.query(
      `DELETE FROM "${schema}"."classifier_templates" WHERE "template_name" = $1 AND "created_by_user_id" = 'system'`,
      [TEMPLATE_DATA.template_name],
    );
  }
}
