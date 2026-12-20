export type DsaDifficulty = "Easy" | "Medium";
export type DsaTopic =
  | "Arrays"
  | "Strings"
  | "Hash Map"
  | "Two Pointers"
  | "Stack"
  | "Binary Search"
  | "Linked List"
  | "Trees";

export interface DsaTestCase {
  label: string;
  args: unknown[];
  expected: unknown;
}

export interface DsaProblem {
  id: string;
  title: string;
  topic: DsaTopic;
  difficulty: DsaDifficulty;
  estimatedMinutes: number;
  functionName: string;
  summary: string;
  statement: string;
  examples: { input: string; output: string; explanation?: string }[];
  constraints: string[];
  hints: string[];
  starterCode: string;
  testCases: DsaTestCase[];
  complexity: string;
}

const fn = (name: string, args: string[]) =>
  ["function " + name + "(" + args.join(", ") + ") {", "  // Write your solution here.", "}", ""].join("\n");

export const DSA_PROBLEMS: DsaProblem[] = [
  {
    id: "two-sum", title: "Two Sum", topic: "Arrays", difficulty: "Easy", estimatedMinutes: 15,
    functionName: "twoSum", summary: "Find two indices whose values add up to a target.",
    statement: "Given an array of integers nums and an integer target, return the indices of the two different elements whose values add up to target. Exactly one valid answer exists. Return the pair in either index order.",
    examples: [
      { input: "nums = [2, 7, 11, 15], target = 9", output: "[0, 1]", explanation: "nums[0] + nums[1] equals 9." },
      { input: "nums = [3, 2, 4], target = 6", output: "[1, 2]" }
    ],
    constraints: ["2 <= nums.length <= 10,000", "-1,000,000,000 <= nums[i], target <= 1,000,000,000"],
    hints: ["A brute-force pair check is a useful baseline.", "Can you remember the values you have already visited and the index where each appeared?", "For each value x, look for target - x before storing x."],
    starterCode: fn("twoSum", ["nums", "target"]),
    testCases: [
      { label: "Basic pair", args: [[2, 7, 11, 15], 9], expected: [0, 1] },
      { label: "Pair away from the start", args: [[3, 2, 4], 6], expected: [1, 2] },
      { label: "Repeated value", args: [[3, 3], 6], expected: [0, 1] },
      { label: "Negative values", args: [[-4, 8, 3, 6], 2], expected: [0, 3] }
    ],
    complexity: "Aim for O(n) time and O(n) extra space."
  },
  {
    id: "best-time-stock", title: "Best Time to Buy and Sell Stock", topic: "Arrays", difficulty: "Easy", estimatedMinutes: 18,
    functionName: "maxProfit", summary: "Maximise profit from one buy and one later sell.",
    statement: "You are given prices where prices[i] is the price of a stock on day i. Choose one day to buy and a later day to sell. Return the maximum possible profit. Return 0 when no profitable trade exists.",
    examples: [
      { input: "prices = [7, 1, 5, 3, 6, 4]", output: "5", explanation: "Buy at 1 and sell later at 6." },
      { input: "prices = [7, 6, 4, 3, 1]", output: "0" }
    ],
    constraints: ["1 <= prices.length <= 100,000", "0 <= prices[i] <= 100,000"],
    hints: ["Track the lowest price seen so far.", "At each day, compare today's price with the best buying price so far.", "Update the maximum profit before updating the minimum price."],
    starterCode: fn("maxProfit", ["prices"]),
    testCases: [
      { label: "Best trade in middle", args: [[7, 1, 5, 3, 6, 4]], expected: 5 },
      { label: "Prices only fall", args: [[7, 6, 4, 3, 1]], expected: 0 },
      { label: "Single day", args: [[5]], expected: 0 },
      { label: "Buy at first day", args: [[1, 2]], expected: 1 }
    ],
    complexity: "Aim for O(n) time and O(1) extra space."
  },
  {
    id: "contains-duplicate", title: "Contains Duplicate", topic: "Hash Map", difficulty: "Easy", estimatedMinutes: 12,
    functionName: "containsDuplicate", summary: "Detect whether any value appears at least twice.",
    statement: "Given an integer array nums, return true if any value appears more than once. Return false when every value is unique.",
    examples: [
      { input: "nums = [1, 2, 3, 1]", output: "true" },
      { input: "nums = [1, 2, 3, 4]", output: "false" }
    ],
    constraints: ["1 <= nums.length <= 100,000", "-1,000,000,000 <= nums[i] <= 1,000,000,000"],
    hints: ["Compare the array length with the number of distinct values.", "A Set can answer whether a value has appeared before.", "You can also return as soon as you discover a repeated value."],
    starterCode: fn("containsDuplicate", ["nums"]),
    testCases: [
      { label: "Duplicate at the end", args: [[1, 2, 3, 1]], expected: true },
      { label: "All unique", args: [[1, 2, 3, 4]], expected: false },
      { label: "Repeated negatives", args: [[-2, 0, -2]], expected: true },
      { label: "Single item", args: [[9]], expected: false }
    ],
    complexity: "Aim for O(n) average time and O(n) extra space."
  },
  {
    id: "valid-anagram", title: "Valid Anagram", topic: "Hash Map", difficulty: "Easy", estimatedMinutes: 15,
    functionName: "isAnagram", summary: "Check whether two strings contain the same characters.",
    statement: "Given strings s and t, return true if t is an anagram of s. An anagram uses every character from the other string exactly once. Inputs contain lowercase English letters.",
    examples: [
      { input: 's = "anagram", t = "nagaram"', output: "true" },
      { input: 's = "rat", t = "car"', output: "false" }
    ],
    constraints: ["0 <= s.length, t.length <= 50,000", "s and t contain lowercase English letters"],
    hints: ["An anagram must have the same length.", "Count how often each character appears.", "A 26-slot frequency array is enough for lowercase English letters."],
    starterCode: fn("isAnagram", ["s", "t"]),
    testCases: [
      { label: "Same character counts", args: ["anagram", "nagaram"], expected: true },
      { label: "Different characters", args: ["rat", "car"], expected: false },
      { label: "Different lengths", args: ["a", "ab"], expected: false },
      { label: "Empty strings", args: ["", ""], expected: true }
    ],
    complexity: "Aim for O(n) time and O(1) space for the fixed alphabet."
  },
  {
    id: "valid-palindrome", title: "Valid Palindrome", topic: "Two Pointers", difficulty: "Easy", estimatedMinutes: 15,
    functionName: "isPalindrome", summary: "Ignore punctuation and letter casing while checking a palindrome.",
    statement: "Given a string s, return true if it reads the same forward and backward after converting letters to lowercase and removing every non-alphanumeric character.",
    examples: [
      { input: '"A man, a plan, a canal: Panama"', output: "true" },
      { input: '"race a car"', output: "false" }
    ],
    constraints: ["1 <= s.length <= 200,000", "s may contain letters, digits, spaces and punctuation"],
    hints: ["You can normalise the string first, then compare it with its reverse.", "A two-pointer scan avoids building another full string.", "Move both pointers inward and skip characters that are not letters or digits."],
    starterCode: fn("isPalindrome", ["s"]),
    testCases: [
      { label: "Punctuation and case", args: ["A man, a plan, a canal: Panama"], expected: true },
      { label: "Not a palindrome", args: ["race a car"], expected: false },
      { label: "Only punctuation", args: ["!!!"], expected: true },
      { label: "Digits included", args: ["0P"], expected: false }
    ],
    complexity: "Aim for O(n) time and O(1) extra space."
  },
  {
    id: "move-zeroes", title: "Move Zeroes", topic: "Two Pointers", difficulty: "Easy", estimatedMinutes: 18,
    functionName: "moveZeroes", summary: "Move all zeroes to the end while preserving order.",
    statement: "Given an integer array nums, return a new array with all non-zero values in their original order followed by all zeroes. Do not change the relative order of non-zero values.",
    examples: [
      { input: "nums = [0, 1, 0, 3, 12]", output: "[1, 3, 12, 0, 0]" },
      { input: "nums = [0]", output: "[0]" }
    ],
    constraints: ["1 <= nums.length <= 100,000", "-2^31 <= nums[i] <= 2^31 - 1"],
    hints: ["First decide where the next non-zero value belongs.", "Use a write pointer for the next available non-zero position.", "After placing non-zero values, fill the remaining positions with zero."],
    starterCode: fn("moveZeroes", ["nums"]),
    testCases: [
      { label: "Zeroes in between", args: [[0, 1, 0, 3, 12]], expected: [1, 3, 12, 0, 0] },
      { label: "Already non-zero", args: [[1, 2, 3]], expected: [1, 2, 3] },
      { label: "All zeroes", args: [[0, 0]], expected: [0, 0] },
      { label: "Zero at end", args: [[1, 0, 1]], expected: [1, 1, 0] }
    ],
    complexity: "Aim for O(n) time and O(1) extra space, excluding the returned array."
  },
  {
    id: "valid-parentheses", title: "Valid Parentheses", topic: "Stack", difficulty: "Easy", estimatedMinutes: 18,
    functionName: "isValid", summary: "Validate matching bracket pairs and their order.",
    statement: "Given a string containing only (, ), {, }, [ and ], determine whether the brackets are valid. Every opening bracket must be closed by the same type, in the correct order.",
    examples: [
      { input: 's = "()"', output: "true" },
      { input: 's = "([)]"', output: "false" }
    ],
    constraints: ["1 <= s.length <= 10,000", "s contains only bracket characters"],
    hints: ["The most recent opening bracket must close first.", "A stack naturally stores the opening brackets that are waiting to close.", "When a closing bracket appears, compare it with the top of the stack."],
    starterCode: fn("isValid", ["s"]),
    testCases: [
      { label: "Simple pair", args: ["()"], expected: true },
      { label: "Nested pairs", args: ["()[]{}"], expected: true },
      { label: "Wrong order", args: ["([)]"], expected: false },
      { label: "Unclosed opening", args: ["((("], expected: false }
    ],
    complexity: "Aim for O(n) time and O(n) stack space."
  },
  {
    id: "binary-search", title: "Binary Search", topic: "Binary Search", difficulty: "Easy", estimatedMinutes: 16,
    functionName: "search", summary: "Find a target in a sorted array in logarithmic time.",
    statement: "Given a sorted array of distinct integers nums and an integer target, return the index of target. Return -1 if it does not exist.",
    examples: [
      { input: "nums = [-1, 0, 3, 5, 9, 12], target = 9", output: "4" },
      { input: "nums = [-1, 0, 3, 5, 9, 12], target = 2", output: "-1" }
    ],
    constraints: ["0 <= nums.length <= 100,000", "All values in nums are distinct and sorted in ascending order"],
    hints: ["Keep a left and right boundary for the remaining search range.", "Check the middle element and discard half of the range.", "Use while (left <= right) and calculate the middle index without scanning."],
    starterCode: fn("search", ["nums", "target"]),
    testCases: [
      { label: "Target in middle", args: [[-1, 0, 3, 5, 9, 12], 9], expected: 4 },
      { label: "Target absent", args: [[-1, 0, 3, 5, 9, 12], 2], expected: -1 },
      { label: "One element found", args: [[5], 5], expected: 0 },
      { label: "Empty array", args: [[], 3], expected: -1 }
    ],
    complexity: "Aim for O(log n) time and O(1) extra space."
  },
  {
    id: "maximum-subarray", title: "Maximum Subarray", topic: "Arrays", difficulty: "Medium", estimatedMinutes: 22,
    functionName: "maxSubArray", summary: "Find the contiguous subarray with the largest sum.",
    statement: "Given an integer array nums, find the contiguous non-empty subarray with the largest sum and return that sum.",
    examples: [
      { input: "nums = [-2, 1, -3, 4, -1, 2, 1, -5, 4]", output: "6", explanation: "The subarray [4, -1, 2, 1] has sum 6." },
      { input: "nums = [1]", output: "1" }
    ],
    constraints: ["1 <= nums.length <= 100,000", "-10,000 <= nums[i] <= 10,000"],
    hints: ["At each position, decide whether to extend the previous subarray or start fresh.", "Keep a current running best that must include the current element.", "Track a separate global maximum so all-negative arrays work."],
    starterCode: fn("maxSubArray", ["nums"]),
    testCases: [
      { label: "Mixed values", args: [[-2, 1, -3, 4, -1, 2, 1, -5, 4]], expected: 6 },
      { label: "Single value", args: [[1]], expected: 1 },
      { label: "All negative", args: [[-8, -3, -6, -2, -5, -4]], expected: -2 },
      { label: "All positive", args: [[1, 2, 3]], expected: 6 }
    ],
    complexity: "Aim for O(n) time and O(1) extra space."
  },
  {
    id: "longest-substring", title: "Longest Substring Without Repeating Characters", topic: "Strings", difficulty: "Medium", estimatedMinutes: 25,
    functionName: "lengthOfLongestSubstring", summary: "Find the longest substring with all unique characters.",
    statement: "Given a string s, return the length of the longest contiguous substring that contains no repeated characters.",
    examples: [
      { input: 's = "abcabcbb"', output: "3", explanation: '"abc" is one longest substring.' },
      { input: 's = "bbbbb"', output: "1" }
    ],
    constraints: ["0 <= s.length <= 50,000", "s may contain letters, digits, symbols and spaces"],
    hints: ["A sliding window keeps the current substring valid.", "Remember the most recent index where each character appeared.", "When a repeated character is inside the window, move the left boundary past its previous index."],
    starterCode: fn("lengthOfLongestSubstring", ["s"]),
    testCases: [
      { label: "Repeating pattern", args: ["abcabcbb"], expected: 3 },
      { label: "Same character", args: ["bbbbb"], expected: 1 },
      { label: "Two character window", args: ["pwwkew"], expected: 3 },
      { label: "Empty string", args: [""], expected: 0 }
    ],
    complexity: "Aim for O(n) time and O(k) space for the character window."
  },
  {
    id: "product-except-self", title: "Product of Array Except Self", topic: "Arrays", difficulty: "Medium", estimatedMinutes: 25,
    functionName: "productExceptSelf", summary: "Return products without using division.",
    statement: "Given an integer array nums, return an array answer where answer[i] is the product of every element of nums except nums[i]. Do not use division.",
    examples: [
      { input: "nums = [1, 2, 3, 4]", output: "[24, 12, 8, 6]" },
      { input: "nums = [-1, 1, 0, -3, 3]", output: "[0, 0, 9, 0, 0]" }
    ],
    constraints: ["2 <= nums.length <= 100,000", "The product of any prefix or suffix fits in a 32-bit integer"],
    hints: ["For each position, separate the product to its left from the product to its right.", "A first pass can store prefix products.", "A second pass can multiply by a rolling suffix product."],
    starterCode: fn("productExceptSelf", ["nums"]),
    testCases: [
      { label: "Positive values", args: [[1, 2, 3, 4]], expected: [24, 12, 8, 6] },
      { label: "Contains zero", args: [[-1, 1, 0, -3, 3]], expected: [0, 0, 9, 0, 0] },
      { label: "Two values", args: [[2, 3]], expected: [3, 2] },
      { label: "Two zeroes", args: [[0, 0, 5]], expected: [0, 0, 0] }
    ],
    complexity: "Aim for O(n) time and O(1) extra space excluding the output array."
  },
  {
    id: "group-anagrams", title: "Group Anagrams", topic: "Hash Map", difficulty: "Medium", estimatedMinutes: 28,
    functionName: "groupAnagrams", summary: "Group words that are anagrams of one another.",
    statement: "Given an array of lowercase English words, group the anagrams together. The order of groups does not matter, but the words within each group should stay in their original input order.",
    examples: [
      { input: 'strs = ["eat", "tea", "tan", "ate", "nat", "bat"]', output: '[["eat", "tea", "ate"], ["tan", "nat"], ["bat"]]' },
      { input: 'strs = [""]', output: '[[""]]' }
    ],
    constraints: ["1 <= strs.length <= 10,000", "0 <= strs[i].length <= 100", "strs[i] contains lowercase English letters"],
    hints: ["Anagrams share the same sorted-character signature.", "Use that signature as a key in a map.", "Append each word to its key's group to preserve the original order within that group."],
    starterCode: fn("groupAnagrams", ["strs"]),
    testCases: [
      { label: "Three groups", args: [["eat", "tea", "tan", "ate", "nat", "bat"]], expected: [["eat", "tea", "ate"], ["tan", "nat"], ["bat"]] },
      { label: "Empty word", args: [[""]], expected: [[""]] },
      { label: "Single word", args: [["abc"]], expected: [["abc"]] }
    ],
    complexity: "Aim for O(n * k log k) time with sorting, where k is the maximum word length."
  },
  {
    id: "top-k-frequent", title: "Top K Frequent Elements", topic: "Hash Map", difficulty: "Medium", estimatedMinutes: 25,
    functionName: "topKFrequent", summary: "Return the k most frequent values.",
    statement: "Given an integer array nums and an integer k, return the k most frequent values. For equal frequencies, place the smaller number first so the output is deterministic.",
    examples: [
      { input: "nums = [1, 1, 1, 2, 2, 3], k = 2", output: "[1, 2]" },
      { input: "nums = [1], k = 1", output: "[1]" }
    ],
    constraints: ["1 <= nums.length <= 100,000", "k is between 1 and the number of distinct values"],
    hints: ["Count each number with a map.", "Sort distinct values by frequency in descending order.", "Use the numeric value as a tie-breaker for equal frequencies."],
    starterCode: fn("topKFrequent", ["nums", "k"]),
    testCases: [
      { label: "Clear top two", args: [[1, 1, 1, 2, 2, 3], 2], expected: [1, 2] },
      { label: "Frequency tie", args: [[1, 1, 2, 2, 3], 2], expected: [1, 2] },
      { label: "One distinct value", args: [[4, 4, 4], 1], expected: [4] }
    ],
    complexity: "Aim for O(n log n) time or better."
  },
  {
    id: "merge-intervals", title: "Merge Intervals", topic: "Arrays", difficulty: "Medium", estimatedMinutes: 30,
    functionName: "merge", summary: "Merge every pair of overlapping intervals.",
    statement: "Given an array of intervals where each interval is [start, end], merge all overlapping intervals and return the resulting non-overlapping intervals sorted by start value.",
    examples: [
      { input: "intervals = [[1, 3], [2, 6], [8, 10], [15, 18]]", output: "[[1, 6], [8, 10], [15, 18]]" },
      { input: "intervals = [[1, 4], [4, 5]]", output: "[[1, 5]]" }
    ],
    constraints: ["1 <= intervals.length <= 10,000", "0 <= start <= end <= 100,000"],
    hints: ["Sort intervals by their start value.", "Keep the latest merged interval in the output.", "If the next start is at most the latest end, extend that end; otherwise add a new interval."],
    starterCode: fn("merge", ["intervals"]),
    testCases: [
      { label: "Several overlaps", args: [[[1, 3], [2, 6], [8, 10], [15, 18]]], expected: [[1, 6], [8, 10], [15, 18]] },
      { label: "Touching boundaries", args: [[[1, 4], [4, 5]]], expected: [[1, 5]] },
      { label: "Already separate", args: [[[1, 2], [3, 4]]], expected: [[1, 2], [3, 4]] },
      { label: "One interval", args: [[[2, 7]]], expected: [[2, 7]] }
    ],
    complexity: "Aim for O(n log n) time due to sorting."
  },
  {
    id: "reverse-string", title: "Reverse String", topic: "Strings", difficulty: "Easy", estimatedMinutes: 10,
    functionName: "reverseString", summary: "Return a string with its characters in reverse order.",
    statement: "Given a string s, return a new string containing the same characters in reverse order. Spaces and punctuation are preserved.",
    examples: [
      { input: 's = "hello"', output: '"olleh"' },
      { input: 's = "ProofMatch"', output: '"hctaMfoorP"' }
    ],
    constraints: ["0 <= s.length <= 100,000"],
    hints: ["A built-in array conversion can make this straightforward.", "You can also use two pointers and swap characters in a mutable array.", "Remember that JavaScript strings are immutable."],
    starterCode: fn("reverseString", ["s"]),
    testCases: [
      { label: "Word", args: ["hello"], expected: "olleh" },
      { label: "Mixed case", args: ["ProofMatch"], expected: "hctaMfoorP" },
      { label: "Empty", args: [""], expected: "" },
      { label: "Spaces", args: ["a b"], expected: "b a" }
    ],
    complexity: "Aim for O(n) time and O(n) output space."
  },
  {
    id: "climbing-stairs", title: "Climbing Stairs", topic: "Arrays", difficulty: "Easy", estimatedMinutes: 16,
    functionName: "climbStairs", summary: "Count ways to reach the top using one- or two-step moves.",
    statement: "You are climbing a staircase with n steps. Each time you can climb either 1 or 2 steps. Return the number of distinct ways to reach the top.",
    examples: [
      { input: "n = 2", output: "2", explanation: "There are two ways: 1+1 and 2." },
      { input: "n = 3", output: "3" }
    ],
    constraints: ["1 <= n <= 45"],
    hints: ["The final move comes from either one step below or two steps below.", "This creates a Fibonacci-style recurrence.", "Keep only the previous two results instead of storing the whole table."],
    starterCode: fn("climbStairs", ["n"]),
    testCases: [
      { label: "Two steps", args: [2], expected: 2 },
      { label: "Three steps", args: [3], expected: 3 },
      { label: "One step", args: [1], expected: 1 },
      { label: "Five steps", args: [5], expected: 8 }
    ],
    complexity: "Aim for O(n) time and O(1) extra space."
  },
  {
    id: "max-depth-tree", title: "Maximum Depth of Binary Tree", topic: "Trees", difficulty: "Easy", estimatedMinutes: 20,
    functionName: "maxDepth", summary: "Find the longest path from a root node to a leaf.",
    statement: "A tree is represented as nested objects: each non-null node has { val, left, right }, and an absent child is null. Return the number of nodes along the longest root-to-leaf path. The input itself may be null.",
    examples: [
      { input: "root = { val: 1, left: { val: 2, left: null, right: null }, right: null }", output: "2" },
      { input: "root = null", output: "0" }
    ],
    constraints: ["0 <= number of nodes <= 10,000", "Node values are integers"],
    hints: ["The depth of an empty tree is zero.", "For a non-empty node, its depth is one plus the larger child depth.", "A recursive depth-first traversal is a natural fit."],
    starterCode: fn("maxDepth", ["root"]),
    testCases: [
      { label: "Two levels", args: [{ val: 1, left: { val: 2, left: null, right: null }, right: null }], expected: 2 },
      { label: "Empty tree", args: [null], expected: 0 },
      { label: "Three levels", args: [{ val: 1, left: { val: 2, left: { val: 3, left: null, right: null }, right: null }, right: { val: 4, left: null, right: null } }], expected: 3 }
    ],
    complexity: "Aim for O(n) time and O(h) recursion space, where h is tree height."
  },
  {
    id: "reverse-linked-list", title: "Reverse Linked List", topic: "Linked List", difficulty: "Easy", estimatedMinutes: 22,
    functionName: "reverseList", summary: "Reverse the order of nodes in a singly linked list.",
    statement: "For this browser exercise, a linked list is represented as an array of node values. Return a new array with the values in reverse order. Think about how the usual previous, current and next pointer solution works on nodes.",
    examples: [
      { input: "head = [1, 2, 3, 4, 5]", output: "[5, 4, 3, 2, 1]" },
      { input: "head = []", output: "[]" }
    ],
    constraints: ["0 <= head.length <= 100,000", "Values are integers"],
    hints: ["A stack-like approach is easy to reason about first.", "Try building the output from the end of the input.", "For a real linked list, maintain previous and next pointers while walking once."],
    starterCode: fn("reverseList", ["head"]),
    testCases: [
      { label: "Five nodes", args: [[1, 2, 3, 4, 5]], expected: [5, 4, 3, 2, 1] },
      { label: "Empty list", args: [[]], expected: [] },
      { label: "One node", args: [[7]], expected: [7] }
    ],
    complexity: "Aim for O(n) time. The array version needs O(n) output space."
  }
];

export const DSA_TOPICS: DsaTopic[] = [
  "Arrays", "Strings", "Hash Map", "Two Pointers", "Stack", "Binary Search", "Linked List", "Trees"
];
