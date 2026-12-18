import { define, system } from '@hygraph/cli/define'
import { loadEnvFile } from 'node:process'

const enterprise = process.env.ATLAS_TARGET === 'enterprise'
if (!process.env.HYGRAPH_TOKEN) loadEnvFile(enterprise ? '.env.enterprise-setup' : '.env.setup')
const federated = enterprise || process.env.HYGRAPH_FEDERATED === 'true'
const f = define.field
const source = define.restRemoteSource({
  prefix: 'PokeApi',
  displayName: 'PokéAPI',
  url: 'https://pokeapi.co',
  remoteTypeDefinitions: `
    type Resource { name: String }
    type Slot { type: Resource }
    type Stat { stat: Resource base_stat: Int }
    type Ability { ability: Resource is_hidden: Boolean }
    type SpeciesData {
      id: Int name: String height: Int weight: Int
      types: [Slot] stats: [Stat] abilities: [Ability]
    }
  `,
})

const identity = () => [
  f.singleLine({
    apiId: 'title',
    displayName: 'Title',
    required: true,
    title: true,
  }),
  f.singleLine({
    apiId: 'slug',
    displayName: 'URL slug',
    required: true,
    unique: true,
  }),
]
const intro = () =>
  f.singleLine({ apiId: 'intro', displayName: 'Short introduction' })
const Author = define.model({
  apiId: 'Author',
  apiIdPlural: 'Authors',
  displayName: 'Author',
  fields: [
    ...identity(),
    f.richText({ apiId: 'bio', displayName: 'Biography' }),
  ],
})
const Category = define.model({
  apiId: 'Category',
  apiIdPlural: 'Categories',
  displayName: 'Category',
  fields: [...identity(), intro()],
})
const FieldQuestion = define.component({
  apiId: 'FieldQuestion',
  apiIdPlural: 'FieldQuestions',
  displayName: 'Field question',
  description: 'Ask readers to spot a detail or compare two Pokémon. They can reveal the answer after making a guess.',
  fields: [
    f.singleLine({ apiId: 'question', displayName: 'Question', required: true, title: true }),
    f.multiline({ apiId: 'answer', displayName: 'Answer', required: true }),
  ],
})
const quizFields = () => enterprise ? [
  f.component({ apiId: 'fieldQuiz', displayName: 'Field quiz', component: () => FieldQuestion, list: true }),
] : []
const Profile = define.model({
  apiId: 'PokemonProfile',
  apiIdPlural: 'PokemonProfiles',
  displayName: 'Pokémon profile',
  fields: [
    ...identity(),
    intro(),
    f.int({
      apiId: 'dexNumber',
      displayName: 'National Pokédex number',
      required: true,
      unique: true,
    }),
    f.richText({ apiId: 'notes', displayName: 'Field notes' }),
    ...(federated
      ? [
          f.remote({
            apiId: 'pokemon',
            displayName: 'PokéAPI data',
            source,
            returnType: 'SpeciesData',
            method: 'GET',
            path: '/api/v2/pokemon/{{doc.dexNumber}}/',
            cacheTTLSeconds: 86400,
          }),
        ]
      : []),
    f.referenceTwoWay({
      apiId: 'articles',
      displayName: 'Journal articles',
      to: () => Article,
      reverse: 'subjects',
      list: true,
    }),
    f.referenceTwoWay({
      apiId: 'collections',
      displayName: 'Collections',
      to: () => Collection,
      reverse: 'members',
      list: true,
    }),
    ...quizFields(),
  ],
})
const Article = define.model({
  apiId: 'Article',
  apiIdPlural: 'Articles',
  displayName: 'Journal article',
  fields: [
    ...identity(),
    intro(),
    f.asset({
      apiId: 'cover',
      displayName: 'Cover image',
      reverse: 'articleCovers',
    }),
    f.richText({ apiId: 'body', displayName: 'Article body' }),
    f.referenceOneWay({
      apiId: 'author',
      displayName: 'Author',
      to: () => Author,
    }),
    f.referenceOneWay({
      apiId: 'category',
      displayName: 'Category',
      to: () => Category,
    }),
    f.referenceTwoWay({
      apiId: 'subjects',
      displayName: 'Featured Pokémon',
      to: () => Profile,
      reverse: 'articles',
      list: true,
    }),
    ...quizFields(),
  ],
})
const Collection = define.model({
  apiId: 'Collection',
  apiIdPlural: 'Collections',
  displayName: 'Collection',
  fields: [
    ...identity(),
    intro(),
    f.referenceTwoWay({
      apiId: 'members',
      displayName: 'Pokémon',
      to: () => Profile,
      reverse: 'collections',
      list: true,
    }),
  ],
})
const Homepage = define.model({
  apiId: 'Homepage',
  apiIdPlural: 'Homepages',
  displayName: 'Homepage',
  fields: [
    ...identity(),
    intro(),
    f.referenceOneWay({
      apiId: 'spotlight',
      displayName: 'Pokémon of the week',
      to: () => Profile,
    }),
    f.referenceOneWay({
      apiId: 'stories',
      displayName: 'Featured stories',
      to: () => Article,
      list: true,
    }),
    f.referenceOneWay({
      apiId: 'picks',
      displayName: 'Curated collections',
      to: () => Collection,
      list: true,
    }),
  ],
})
export default define.target({
  name: 'master',
  project: enterprise ? 'cdba626920d342b4abbacc17e90806d3' : 'cfc4c57801d24efaa05d7855927e6aa1',
  environment: 'master',
  endpoint: 'https://management-eu-west-2.hygraph.com/graphql',
  token: process.env.HYGRAPH_TOKEN ?? '',
  apply: define.environment({
    locales: [
      define.locale({
        apiId: 'en',
        displayName: 'English',
        description: 'System locale',
        isDefault: true,
      }),
    ],
    stages: [system.stage.draft(), system.stage.published()],
    components: enterprise ? [FieldQuestion] : [],
    remoteSources: federated ? [source] : [],
    models: [
      system.model.asset({
        fields: [
          f.assetReverseField({
            apiId: 'articleCovers',
            displayName: 'Article covers',
            to: () => Article,
            reverse: 'cover',
          }),
        ],
      }),
      system.model.query({ fields: [] }),
      Profile,
      Article,
      Author,
      Category,
      Collection,
      Homepage,
    ],
  }),
})
