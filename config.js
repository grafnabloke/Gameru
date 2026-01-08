// config.js
// йнмтхцспюжхъ опхкнфемхъ "дбнимюъ пеюкэмнярэ" v1.0
// бмхлюмхе: ме хяонкэгсире гдеяэ SERVICE_ROLE йкчв! рнкэйн ANON_KEY.

window.CONFIG = {
    // 1. мюярпнийх SUPABASE (гюлемхре мю ябнх!)
    SUPABASE: {
        URL: 'https://ahvyudrhrpevfcgucflh.supabase.co',
        ANON_KEY: 'sb_publishable_IqHgLP0z-aZgac8NRCpdZw_5yMqB6Ti'
    },

    // 2. яейпермши йкчв дкъ пнкх янгдюрекъ/юдлхмю
    CREATOR_SECRET_KEY: 'DR_CREATOR_2024',

    // 3. мюярпнийх бюкхдюжхх
    VALIDATION: {
        NICKNAME_MIN_LENGTH: 3,
        NICKNAME_MAX_LENGTH: 20
    },

    // 4. мюгбюмхъ осреи
    PATHS: {
        NAME: 'хлъ',
        RATING: 'пеирхмц'
    }
};

console.log('йНМТХЦСПЮЖХЪ дБНИМНИ пЕЮКЭМНЯРХ ГЮЦПСФЕМЮ.');