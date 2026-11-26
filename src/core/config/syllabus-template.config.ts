export const SYLLABUS_TEMPLATE_CONTENT = `Section I: Number and Numeration
Topic: Number Bases and Modular Arithmetic #number-bases #modular-arithmetic #number-theory
Subtopic: Operations in different number bases (addition, subtraction, multiplication, division) #number-bases #arithmetic
Subtopic: Conversion from one base to another (including fractional parts) #number-bases #conversions
Subtopic: Concept and basic operations in modular arithmetic and daily life applications #modular-arithmetic #word-problems

Topic: Fractions, Decimals, Approximations, and Percentages #fractions #decimals #percentages #ratios
Subtopic: Basic operations on positive/negative integers, rational numbers, fractions, and decimals #fractions #decimals #rational-numbers
Subtopic: Significant figures, decimal places, and realistic approximations #approximations #rounding

Section II: Algebra and Functions
Topic: Algebraic Expressions and Fractions #algebra #expressions #fractions
Subtopic: Formulating, evaluating, expanding, and factorizing algebraic expressions #factorization #expansion #algebra
Subtopic: Change of subject of a formula/relation and substitution #formulas #substitution
`;

export const SYLLABUS_TEMPLATE_RULES = [
  'Start each major division with "Section <Roman/Number>: <Section Title>"',
  'Start each topic line with "Topic: <Topic Title> #tag1 #tag2"',
  'Start each subtopic line with "Subtopic: <Subtopic Title> #tag1 #tag2"',
  'Duplicate Section, Topic, and Subtopic names are automatically merged/skipped.',
  'Tags (#hashtag) can be reused across as many subtopics as needed.',
] as const;