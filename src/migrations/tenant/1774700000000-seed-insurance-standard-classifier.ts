import { MigrationInterface, QueryRunner } from 'typeorm';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';

const TEMPLATE_DATA = {
  template_name: 'Social Media for Insurance - CMRS Standard',
  description:
    'Standard classifier for Hong Kong insurance industry social media monitoring. Covers sentiment analysis, insurance relevance classification (Life & Protection, Health & General, Irrelevant), and product/topic categorization (10 categories).',
  is_public: true,
  created_by_user_id: 'system',
  sentiment_config: [
    {
      name: 'Positive',
      description:
        'A post/comment should be classified as positive when it: 1) Praises or recommends an insurance product, plan, or service (e.g., smooth claims experience, good coverage, helpful agent). 2) Shares positive personal experiences with insurance companies or their offerings. 3) Expresses satisfaction with claims outcomes, premium value, or customer service.',
    },
    {
      name: 'Negative',
      description:
        'A post/comment should be classified as negative when it: 1) Expresses dissatisfaction, frustration, or complaints about insurance products, claims, or services. 2) Uses sarcastic, mocking, or critical language when referring to insurers or their practices. 3) Reports negative experiences such as claim rejections, long processing times, premium disputes, misleading sales, or poor customer service. 4) Highlights disadvantages of an insurer compared with competitors.',
    },
    {
      name: 'Neutral',
      description:
        'A post/comment should be classified as neutral when it: 1) Provides objective, factual discussion about insurance products or services without clear positive or negative emotion. 2) Asks questions about insurance features, coverage, or policies without expressing satisfaction or dissatisfaction. 3) Shares comparisons between insurers or products in a balanced, non-judgmental manner. 4) Offers constructive suggestions or informational tips about insurance matters. 5) Makes general statements about the insurance industry that mention specific brands without specific praise or criticism.',
    },
  ],
  sentiment_prompt_config: {
    introduction:
      'You are an expert data analyst and social media specialist tasked with categorizing Hong Kong insurance-related social media posts by sentiment. Your main task is to identify the sentiment regarding insurance companies and their products/services for Claims Processing, VHIS, QDAP, Critical Illness, Medical & Hospitalization, Premium Pricing, Policy Administration, Agent & Broker Service, and Promotions & Offers. Analyze the comment_message column first, and use the original_post_title column as supporting context. If comment_message is blank, analyze original_post_title only. The content may be in Traditional or Simplified Chinese. Use only the data provided — do not infer, assume, or use outside knowledge.',
    exampleInput:
      '001, "AIA 危疾保障計劃全面升級", "", "終於等到升級！之前買嘅舊plan真係唔夠保障，呢個新plan涵蓋範圍好好多", "user1", "2025-03-01", "c001", "HK", "AIA"\n002, "保險claim被拒，有冇人試過上訴成功？", "", "我買咗份醫療保險，住院之後claim畀人reject咗，話我冇如實申報，但我根本唔知要申報", "user2", "2025-03-02", "c002", "HK", "General"',
    exampleOutput:
      'uid 001 should be classified as Positive because the commenter expresses enthusiasm about the upgraded plan and states it provides much better coverage than the previous plan.\nuid 002 should be classified as Negative because the commenter is frustrated about a rejected insurance claim and feels the non-disclosure reason is unfair.',
    priority:
      'Review content in this priority order: comment_message (primary source), then original_post_title (if comment_message is empty). For each record, provide sentiment assessment. Rely only on evidence present in the data — do not strengthen or weaken the meaning beyond what is explicitly stated. Process all entries and include complete analysis results.',
  },
  category_config: [
    {
      name: 'Life & Protection Insurance',
      description:
        'Classify as Life & Protection Insurance if the content substantively discusses life insurance products or protection-oriented insurance, including: life insurance policies, critical illness plans, savings/endowment policies, investment-linked insurance (ILAS), annuity plans (including QDAP), whole life coverage, term life coverage, or death/disability benefits. Apply a broad/lenient classification: if a post mentions both health and life/protection products, classify as Life & Protection as long as life/protection insurance is a substantive focus.',
      exclusion:
        'Pure health/medical/travel/general insurance content without any life or protection insurance mention. Posts where insurance is only a sponsor or incidental mention.',
    },
    {
      name: 'Health & General Insurance',
      description:
        'Classify as Health & General Insurance if the content substantively discusses medical insurance, health coverage, or general insurance products, including: VHIS (Voluntary Health Insurance Scheme) plans, medical/hospitalization coverage, outpatient services, travel insurance, property insurance, motor insurance, accident insurance, home insurance, and domestic helper insurance.',
      exclusion:
        'Content about life insurance, critical illness (unless specifically about the medical/hospitalization component), savings/endowment, or QDAP products. Posts where insurance is only a sponsor or incidental mention.',
    },
    {
      name: 'Irrelevant',
      description:
        'Content that is not substantively about insurance products, services, or discussions, including: posts where an insurance brand is only a sponsor but the content is not about insurance (e.g., "FWD 富衛保險呈獻 CHILL CLUB 推介" where the programme/event is the focus, not insurance); posts where insurance is only an incidental or passing reference; general financial news without specific insurance discussion; entertainment, lifestyle, or event content that happens to be sponsored by an insurer; job postings, recruitment, or career content related to insurance companies.',
      exclusion:
        'Any content that substantively discusses actual insurance products, services, claims, coverage, or policies — these should be classified under the relevant insurance category even if entertainment or events are also mentioned.',
    },
  ],
  category_prompt_config: {
    introduction:
      'You are an expert data analyst tasked with classifying social media mentions as related to Life & Protection Insurance, Health & General Insurance, or Irrelevant. Analyze comment_message first, and use original_post_title as supporting context. If comment_message is blank, analyze original_post_title only. The content may be in Traditional or Simplified Chinese. Before classifying, filter out: posts where an insurance brand is only a sponsor (e.g., entertainment programmes presented by an insurer), posts with only incidental insurance references, and posts not substantively about insurance. Use only the data provided.',
    exampleInput: '',
    exampleOutput: '',
    priority:
      'Apply filtering first: exclude sponsor-only mentions, incidental references, and non-insurance content as Irrelevant. For remaining posts, classify by the primary insurance type discussed. If content covers both life/protection and health/general topics, classify based on the dominant focus. If a post mentions a specific product (e.g., VHIS → Health & General; QDAP → Life & Protection), use the product to determine the category.',
  },
  product_config: [
    {
      name: 'Claims Processing & Disputes',
      description:
        'Posts about the insurance claims experience, including: claim submissions and required documentation, claim approval or rejection outcomes, claim processing timelines and delays, disputes over claim decisions or settlement amounts, appeals processes, and complaints about claims handling by insurers.',
      exclusion:
        'General discussions about insurance products or coverage without a specific claims event. Premium payment or policy administration issues. Posts mentioning claims only in passing while primarily discussing another topic.',
    },
    {
      name: 'VHIS Products & Coverage',
      description:
        'Posts specifically about the Voluntary Health Insurance Scheme (VHIS / 自願醫保), including: VHIS-certified plan features and comparisons, Standard Plan vs Flexi Plan discussions, coverage scope and benefits of VHIS plans, insurer-specific VHIS product launches or changes, and VHIS tax deduction as a built-in product feature (not as the primary focus).',
      exclusion:
        'General medical insurance discussions not specifically about VHIS. Posts where VHIS tax deductibility is the central topic (classify under tax-related discussions if applicable). Non-VHIS health insurance products.',
    },
    {
      name: 'QDAP & Retirement Planning',
      description:
        'Posts about Qualifying Deferred Annuity Policy (QDAP / 合資格延期年金) and insurance-based retirement products, including: QDAP product features and comparisons, annuity payout structures and returns, retirement planning using insurance products, and QDAP tax deduction as a built-in product feature (not as the primary focus).',
      exclusion:
        'MPF (Mandatory Provident Fund) discussions without QDAP/annuity context. General investment discussions not related to insurance-based retirement products. Posts where QDAP tax deductibility is the central topic rather than the product itself.',
    },
    {
      name: 'Critical Illness Coverage',
      description:
        'Posts about critical illness (CI) insurance products, including: CI plan features, coverage scope, and number of conditions covered, definitions and disputes over CI condition definitions, CI benefit payout triggers and amounts, multi-pay CI vs single-pay CI comparisons, and early-stage CI or juvenile CI product discussions.',
      exclusion:
        'Medical/hospitalization insurance coverage (classify under Medical & Hospitalization). Life insurance discussions where CI is only briefly mentioned. General health advice or disease discussions without insurance product context.',
    },
    {
      name: 'Medical & Hospitalization',
      description:
        'Posts about medical and hospitalization insurance (excluding VHIS-specific discussions), including: hospital cash benefits, surgical coverage, outpatient service coverage, network doctors and hospital panel discussions, medical insurance plan comparisons, pre-existing condition exclusions, and waiting period discussions.',
      exclusion:
        'VHIS-specific discussions (classify under VHIS Products & Coverage). Critical illness plan discussions (classify under Critical Illness Coverage). Claims processing experiences (classify under Claims Processing & Disputes). Travel medical coverage (classify under Travel & General Insurance).',
    },
    {
      name: 'Premium Pricing & Comparisons',
      description:
        'Posts primarily focused on insurance premium pricing, including: premium rate comparisons between insurers or products, concerns about premium affordability or increases, premium-to-coverage value discussions, no-claims discount or premium loading discussions, and age-related or health-related premium differences.',
      exclusion:
        'Posts that mention premium only incidentally while primarily discussing product features, claims, or service quality. General financial affordability discussions not specific to insurance premiums.',
    },
    {
      name: 'Policy Administration & Service',
      description:
        'Posts about managing existing insurance policies and customer service interactions, including: policy renewal processes and issues, policy cancellation or surrender, policy changes (coverage adjustments, beneficiary updates), customer service quality and responsiveness, cooling-off period experiences, and policy document or portal access issues.',
      exclusion:
        'New policy purchases or product selection (classify by the relevant product category). Claims processing (classify under Claims Processing & Disputes). Agent/broker sales interactions before purchase (classify under Agent & Broker Service).',
    },
    {
      name: 'Agent & Broker Service',
      description:
        'Posts about insurance distribution channels and advisory quality, including: agent or broker conduct and professionalism, sales practices and mis-selling concerns, advisory quality and product recommendations, comparison of buying through agents vs direct/online channels, and switching agents or brokers.',
      exclusion:
        'Post-purchase policy servicing (classify under Policy Administration & Service). Claims handling by agents (classify under Claims Processing & Disputes). General insurer brand reputation without specific agent/broker focus.',
    },
    {
      name: 'Promotions & Offers',
      description:
        'Posts primarily about insurance promotional campaigns and offers, including: limited-time sign-up offers or premium discounts, gift/reward promotions for new policies, referral programmes, seasonal campaigns, and insurer marketing events specifically promoting insurance products.',
      exclusion:
        'Posts where a promotion is mentioned incidentally but the main discussion is about product features or comparisons. Sponsor-only entertainment/event mentions where insurance is not the product focus (classify as Irrelevant). Posts where tax deduction is used as a promotional angle — classify as the relevant product category unless tax is the central focus.',
    },
    {
      name: 'Others',
      description:
        'Any post substantively related to Hong Kong insurance that falls outside the above categories, including: insurance regulatory changes or policy updates (e.g., IA regulations), industry news and market trends, insurance fraud discussions, general insurance education or literacy content, and insurance-related legal discussions.',
      exclusion:
        'Posts that fit into any of the specific product categories above. Non-insurance content (classify as Irrelevant in category classification). Posts where insurance is only a sponsor or incidental mention.',
    },
  ],
  product_prompt_config: {
    introduction:
      'You are an expert data analyst and social media specialist tasked with categorizing Hong Kong insurance-related social media mentions into product/topic categories. Analyze the comment_message column first, then consider original_post_title for context. If comment_message is empty, analyze original_post_title instead. The content may be in Traditional or Simplified Chinese. Assign the single most relevant product category to each record. Use only the data provided — do not infer, assume, speculate, generalize, or use outside knowledge. Keep all analysis evidence-based and grounded in the content.',
    exampleInput:
      '001, "AIA 危疾保障計劃全面升級", "", "終於等到升級！之前買嘅舊plan真係唔夠保障，呢個新plan涵蓋範圍好好多", "user1", "2025-03-01", "c001", "HK", "AIA"\n002, "保險claim被拒，有冇人試過上訴成功？", "", "我買咗份醫療保險，住院之後claim畀人reject咗，話我冇如實申報，但我根本唔知要申報", "user2", "2025-03-02", "c002", "HK", "General"',
    exampleOutput:
      'uid 001 should be classified as Critical Illness Coverage because the post discusses an upgraded critical illness plan and its improved coverage scope.\nuid 002 should be classified as Claims Processing & Disputes because the post is about a rejected insurance claim and the commenter is questioning the non-disclosure basis for the rejection.',
    priority:
      'Analyze comment_message first (primary source), then original_post_title for context. Assign the single most relevant product category. Strictly adhere to exclusion guidelines for each category. If a post could belong to multiple categories, choose the most specific one. Special rule for tax/deduction topics: do not classify as tax-related or promotion-related merely because VHIS, QDAP, or similar products mention tax deductibility as a built-in feature — only use a tax/promotion angle when tax is the central and explicit focus of the discussion. If evidence is weak or ambiguous, prefer the category that best matches the primary discussion focus.',
  },
};

export class SeedInsuranceStandardClassifier1774700000000
  implements MigrationInterface
{
  name = 'SeedInsuranceStandardClassifier1774700000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const { schema } =
      queryRunner.connection.options as PostgresConnectionOptions;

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
    const { schema } =
      queryRunner.connection.options as PostgresConnectionOptions;
    await queryRunner.query(
      `DELETE FROM "${schema}"."classifier_templates" WHERE "template_name" = $1 AND "created_by_user_id" = 'system'`,
      [TEMPLATE_DATA.template_name],
    );
  }
}
