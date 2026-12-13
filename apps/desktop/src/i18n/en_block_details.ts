import type { BlockDetailsTranslations } from './types_block_details'

export const enBlockDetails: BlockDetailsTranslations = {
  usesLabel: 'Good for',
  shortcutLabel: 'Type',
  kinds: {
    paragraph: {
      about: 'Plain text, the body of the page. Write freely; select words to make them bold, link them or color them.',
      uses: ['Notes and explanations', 'Anything that is not a list or a title']
    },
    heading: {
      about: 'The biggest title. Splits a long page into its main parts and shows up in the page outline.',
      uses: ['Main sections of a page', 'A title above a group of blocks'],
      shortcut: '#  then a space'
    },
    heading_2: {
      about: 'A medium title, under a Heading 1. Groups the blocks inside a section.',
      uses: ['Sub-sections', 'Topics inside a chapter'],
      shortcut: '##  then a space'
    },
    heading_3: {
      about: 'A small title for the finest level of structure, still listed in the outline.',
      uses: ['Small groups of points', 'Labels above a list or a table'],
      shortcut: '###  then a space'
    },
    quote: {
      about: 'Sets text apart with a line on its left, so it reads as cited or highlighted.',
      uses: ['Quotes from people or sources', 'A key idea you want to stand out'],
      shortcut: '>  then a space'
    },
    toggle_list: {
      about:
        'A line with an arrow that opens and closes the blocks nested under it, keeping long details out of the way.',
      uses: ['FAQs and answers', 'Long details you only need sometimes'],
      shortcut: '>  then a space, inside a list'
    },
    numbered_list: {
      about: 'A list that numbers itself, and renumbers as you add, remove or move items.',
      uses: ['Steps in order', 'Rankings and priorities'],
      shortcut: '1.  then a space'
    },
    bullet_list: {
      about: 'A simple list with a dot before each item. Press Tab to nest an item under the one above it.',
      uses: ['Ideas and quick points', 'Lists where order does not matter'],
      shortcut: '-  then a space'
    },
    check_list: {
      about: 'Items with a box you can tick. A ticked item is crossed out, so what is left stands out.',
      uses: ['Tasks and to-dos', 'Checklists you repeat'],
      shortcut: '[]  then a space'
    },
    code_block: {
      about:
        'Code in a monospaced box with syntax colors for the language you pick. Spaces and line breaks stay exactly as typed.',
      uses: ['Code snippets and commands', 'Config files, logs and JSON'],
      shortcut: '```  then a space'
    },
    table: {
      about: 'Rows and columns you can add, remove and resize. Each cell holds text with its own formatting.',
      uses: ['Comparing options side by side', 'Small lists of data with several fields']
    },
    image: {
      about:
        'An image from your computer or a link, shown at full width. Drag its edges to resize it and add a caption below.',
      uses: ['Screenshots and diagrams', 'Photos and mockups']
    },
    video: {
      about: 'A video that plays right in the page, from a file or a link.',
      uses: ['Demos and recordings', 'Tutorials next to their notes']
    },
    audio: {
      about: 'An audio player in the page, from a file or a link.',
      uses: ['Voice notes', 'Interviews and podcasts']
    },
    file: {
      about: 'A file attached to the page as a card with its name and size. Click it to open or download.',
      uses: ['PDFs and documents', 'Anything to keep beside the notes about it']
    },
    divider: {
      about: 'A thin horizontal line that separates two parts of the page without a title.',
      uses: ['Breaking up long pages', 'Setting a footer or an aside apart'],
      shortcut: '---'
    },
    page_break: {
      about: 'Starts a new sheet when the page is printed or exported to PDF. On screen it shows as a dashed line.',
      uses: ['Print-ready documents', 'Exports with one section per sheet']
    },
    emoji: {
      about: 'Opens the emoji picker and puts the one you choose where the cursor is.',
      uses: ['Status markers', 'Making headings easier to scan'],
      shortcut: ':  then the emoji name'
    },
    page: {
      about:
        'Creates a new page inside this one and links it here as a block. Click it to open the sub-page; it is also listed under this page in the Library.',
      uses: ['Breaking a big topic into pages', 'Meeting notes, specs or chapters under one parent']
    },
    interactive: {
      about:
        'A small app that runs inside the page: describe it and Brain builds it, start from a template, or paste your own HTML. It can keep its own data.',
      uses: ['Calculators and dashboards', 'Quizzes, flashcards and charts']
    }
  }
}
