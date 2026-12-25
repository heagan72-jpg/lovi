/**
 * Game Data: Recipes, Levels, Kitchen Station Layouts & Orders
 */

export const INGREDIENT_NAMES = {
  tomato: 'Tomato 🍅',
  tomato_chopped: 'Sliced Tomato 🍅',
  lettuce: 'Lettuce 🥬',
  lettuce_chopped: 'Shredded Lettuce 🥬',
  meat: 'Raw Meat 🥩',
  meat_chopped: 'Meat Patty 🥩',
  meat_cooked: 'Cooked Patty 🥩🔥',
  meat_burned: 'Burned Patty 💨',
  bun: 'Burger Bun 🍞',
  cheese: 'Cheese 🧀',
  cheese_chopped: 'Cheese Slice 🧀',
  plate: 'Clean Plate 🍽️',
};

export const RECIPES = [
  {
    id: 'salad',
    name: 'Garden Salad',
    icon: '🥗',
    ingredients: ['lettuce_chopped', 'tomato_chopped'],
    needsPlate: true,
    points: 100,
    timeLimit: 50,
  },
  {
    id: 'burger',
    name: 'Classic Burger',
    icon: '🍔',
    ingredients: ['bun', 'meat_cooked'],
    needsPlate: true,
    points: 120,
    timeLimit: 60,
  },
  {
    id: 'cheeseburger',
    name: 'Cheeseburger',
    icon: '🧀🍔',
    ingredients: ['bun', 'meat_cooked', 'cheese_chopped'],
    needsPlate: true,
    points: 150,
    timeLimit: 65,
  },
];

export const KITCHEN_LEVELS = [
  {
    id: 1,
    name: 'Level 1: Cozy Cafe',
    subtitle: 'Beginner • Open Kitchen Teamwork',
    icon: '☕',
    theme: 'cafe',
    hasDriveThru: false,
    duration: 150, // seconds
    recipes: ['salad', 'burger', 'cheeseburger'],
    targets: { star1: 250, star2: 450, star3: 650 },
    p1Start: { x: -1.2, z: 1.0 },
    p2Start: { x: 1.2, z: 1.0 },
    gridWidth: 8,
    gridHeight: 6,
    // Counters placed along edges and central island
    counters: [
      // Top row (z = -2.5)
      { id: 'c_0_0', x: -3.5, z: -2.5, type: 'crate_tomato' },
      { id: 'c_0_1', x: -2.5, z: -2.5, type: 'crate_lettuce' },
      { id: 'c_0_2', x: -1.5, z: -2.5, type: 'crate_meat' },
      { id: 'c_0_3', x: -0.5, z: -2.5, type: 'crate_bun' },
      { id: 'c_0_4', x: 0.5, z: -2.5, type: 'crate_cheese' },
      { id: 'c_0_5', x: 1.5, z: -2.5, type: 'plate_dispenser' },
      { id: 'c_0_6', x: 2.5, z: -2.5, type: 'stove' },
      { id: 'c_0_7', x: 3.5, z: -2.5, type: 'stove' },

      // Left column
      { id: 'c_1_0', x: -3.5, z: -1.5, type: 'cutting_board' },
      { id: 'c_2_0', x: -3.5, z: -0.5, type: 'cutting_board' },
      { id: 'c_3_0', x: -3.5, z: 0.5, type: 'counter' },
      { id: 'c_4_0', x: -3.5, z: 1.5, type: 'trash' },

      // Right column
      { id: 'c_1_7', x: 3.5, z: -1.5, type: 'counter' },
      { id: 'c_2_7', x: 3.5, z: -0.5, type: 'counter' },
      { id: 'c_3_7', x: 3.5, z: 0.5, type: 'counter' },
      { id: 'c_4_7', x: 3.5, z: 1.5, type: 'counter' },

      // Bottom row (z = 2.5)
      { id: 'c_5_0', x: -3.5, z: 2.5, type: 'counter' },
      { id: 'c_5_1', x: -2.5, z: 2.5, type: 'counter' },
      { id: 'c_5_2', x: -1.5, z: 2.5, type: 'counter' },
      { id: 'c_5_3', x: -0.5, z: 2.5, type: 'serving' },
      { id: 'c_5_4', x: 0.5, z: 2.5, type: 'serving' },
      { id: 'c_5_5', x: 1.5, z: 2.5, type: 'counter' },
      { id: 'c_5_6', x: 2.5, z: 2.5, type: 'counter' },
      { id: 'c_5_7', x: 3.5, z: 2.5, type: 'counter' },

      // Center Island Table
      { id: 'c_i_1', x: -1.0, z: -0.2, type: 'counter' },
      { id: 'c_i_2', x: 0.0, z: -0.2, type: 'counter' },
      { id: 'c_i_3', x: 1.0, z: -0.2, type: 'counter' },
    ]
  },
  {
    id: 2,
    name: 'Level 2: Divided Kitchen',
    subtitle: 'Intermediate • Pass-Through Cooperation',
    icon: '↔️',
    theme: 'divided',
    hasDriveThru: true,
    duration: 180,
    recipes: ['salad', 'burger', 'cheeseburger'],
    targets: { star1: 350, star2: 600, star3: 850 },
    p1Start: { x: -2.0, z: 0.8 },
    p2Start: { x: 2.0, z: 0.8 },
    gridWidth: 10,
    gridHeight: 6,
    // Left side: Prep & Chopping. Right side: Cooking & Serving.
    // Center column (x = 0) is a dividing wall with 3 Pass Counters in middle!
    counters: [
      // Left Room Top
      { id: 'c_2_0_0', x: -4.5, z: -2.5, type: 'crate_tomato' },
      { id: 'c_2_0_1', x: -3.5, z: -2.5, type: 'crate_lettuce' },
      { id: 'c_2_0_2', x: -2.5, z: -2.5, type: 'crate_meat' },
      { id: 'c_2_0_3', x: -1.5, z: -2.5, type: 'crate_cheese' },

      // Right Room Top
      { id: 'c_2_0_5', x: 1.5, z: -2.5, type: 'crate_bun' },
      { id: 'c_2_0_6', x: 2.5, z: -2.5, type: 'plate_dispenser' },
      { id: 'c_2_0_7', x: 3.5, z: -2.5, type: 'stove' },
      { id: 'c_2_0_8', x: 4.5, z: -2.5, type: 'stove' },

      // Left Wall
      { id: 'c_2_1_0', x: -4.5, z: -1.5, type: 'cutting_board' },
      { id: 'c_2_2_0', x: -4.5, z: -0.5, type: 'cutting_board' },
      { id: 'c_2_3_0', x: -4.5, z: 0.5, type: 'counter' },
      { id: 'c_2_4_0', x: -4.5, z: 1.5, type: 'trash' },

      // Right Wall
      { id: 'c_2_1_8', x: 4.5, z: -1.5, type: 'counter' },
      { id: 'c_2_2_8', x: 4.5, z: -0.5, type: 'counter' },
      { id: 'c_2_3_8', x: 4.5, z: 0.5, type: 'serving' },
      { id: 'c_2_4_8', x: 4.5, z: 1.5, type: 'trash' },

      // Bottom Row
      { id: 'c_2_5_0', x: -4.5, z: 2.5, type: 'counter' },
      { id: 'c_2_5_1', x: -3.5, z: 2.5, type: 'counter' },
      { id: 'c_2_5_2', x: -2.5, z: 2.5, type: 'counter' },
      { id: 'c_2_5_3', x: -1.5, z: 2.5, type: 'counter' },
      { id: 'c_2_5_5', x: 1.5, z: 2.5, type: 'counter' },
      { id: 'c_2_5_6', x: 2.5, z: 2.5, type: 'counter' },
      { id: 'c_2_5_7', x: 3.5, z: 2.5, type: 'counter' },
      { id: 'c_2_5_8', x: 4.5, z: 2.5, type: 'counter' },

      // Central Divider Counters (Pass-Through Counters)
      { id: 'c_div_top', x: 0.0, z: -2.5, type: 'counter' },
      { id: 'c_div_p1', x: 0.0, z: -1.0, type: 'counter', isPassCounter: true },
      { id: 'c_div_p2', x: 0.0, z: 0.0, type: 'counter', isPassCounter: true },
      { id: 'c_div_p3', x: 0.0, z: 1.0, type: 'counter', isPassCounter: true },
      { id: 'c_div_bot', x: 0.0, z: 2.5, type: 'counter' },
    ]
  },
  {
    id: 3,
    name: 'Level 3: Space Cruiser Bistro',
    subtitle: 'Advanced • Timed Rush & Shifting Counters',
    icon: '🚀',
    theme: 'space',
    hasDriveThru: true,
    duration: 180,
    recipes: ['salad', 'burger', 'cheeseburger'],
    targets: { star1: 450, star2: 750, star3: 1050 },
    p1Start: { x: -2.0, z: 1.2 },
    p2Start: { x: 2.0, z: 1.2 },
    gridWidth: 10,
    gridHeight: 7,
    counters: [
      // Top Row
      { id: 'c_3_0_0', x: -4.5, z: -3.0, type: 'crate_tomato' },
      { id: 'c_3_0_1', x: -3.5, z: -3.0, type: 'crate_lettuce' },
      { id: 'c_3_0_2', x: -2.5, z: -3.0, type: 'crate_meat' },
      { id: 'c_3_0_3', x: -1.5, z: -3.0, type: 'crate_cheese' },
      { id: 'c_3_0_4', x: 0.0, z: -3.0, type: 'counter' },
      { id: 'c_3_0_5', x: 1.5, z: -3.0, type: 'crate_bun' },
      { id: 'c_3_0_6', x: 2.5, z: -3.0, type: 'plate_dispenser' },
      { id: 'c_3_0_7', x: 3.5, z: -3.0, type: 'stove' },
      { id: 'c_3_0_8', x: 4.5, z: -3.0, type: 'stove' },

      // Left Wall
      { id: 'c_3_1_0', x: -4.5, z: -1.8, type: 'cutting_board' },
      { id: 'c_3_2_0', x: -4.5, z: -0.6, type: 'cutting_board' },
      { id: 'c_3_3_0', x: -4.5, z: 0.6, type: 'cutting_board' },
      { id: 'c_3_4_0', x: -4.5, z: 1.8, type: 'trash' },

      // Right Wall
      { id: 'c_3_1_8', x: 4.5, z: -1.8, type: 'stove' },
      { id: 'c_3_2_8', x: 4.5, z: -0.6, type: 'serving' },
      { id: 'c_3_3_8', x: 4.5, z: 0.6, type: 'serving' },
      { id: 'c_3_4_8', x: 4.5, z: 1.8, type: 'trash' },

      // Bottom Row
      { id: 'c_3_5_0', x: -4.5, z: 3.0, type: 'counter' },
      { id: 'c_3_5_1', x: -3.5, z: 3.0, type: 'counter' },
      { id: 'c_3_5_2', x: -2.5, z: 3.0, type: 'counter' },
      { id: 'c_3_5_3', x: -1.5, z: 3.0, type: 'counter' },
      { id: 'c_3_5_4', x: 0.0, z: 3.0, type: 'counter' },
      { id: 'c_3_5_5', x: 1.5, z: 3.0, type: 'counter' },
      { id: 'c_3_5_6', x: 2.5, z: 3.0, type: 'counter' },
      { id: 'c_3_5_7', x: 3.5, z: 3.0, type: 'counter' },
      { id: 'c_3_5_8', x: 4.5, z: 3.0, type: 'counter' },

      // Central Work Island
      { id: 'c_3_m_1', x: -1.2, z: 0.0, type: 'counter' },
      { id: 'c_3_m_2', x: 0.0, z: 0.0, type: 'counter' },
      { id: 'c_3_m_3', x: 1.2, z: 0.0, type: 'counter' },
    ]
  }
];

export function createNewOrder(allowedRecipeIds = ['salad', 'burger']) {
  const matchingRecipes = RECIPES.filter(r => allowedRecipeIds.includes(r.id));
  const recipe = matchingRecipes[Math.floor(Math.random() * matchingRecipes.length)] || RECIPES[0];
  return {
    orderId: 'ord_' + Math.random().toString(36).substring(2, 9),
    recipeId: recipe.id,
    name: recipe.name,
    icon: recipe.icon,
    ingredients: [...recipe.ingredients],
    timeTotal: recipe.timeLimit,
    timeLeft: recipe.timeLimit,
    points: recipe.points,
  };
}

export const QUICK_CHAT_MESSAGES = [
  { id: 'meat', text: 'Need meat', icon: '🥩' },
  { id: 'tomato', text: 'Need tomato', icon: '🍅' },
  { id: 'lettuce', text: 'Need lettuce', icon: '🥬' },
  { id: 'cooking', text: 'I am cooking', icon: '🍳' },
  { id: 'serve', text: 'Serve it', icon: '🛎️' },
  { id: 'fire', text: 'It is burning!', icon: '🔥' },
  { id: 'praise', text: 'Nice one', icon: '⭐' },
];
