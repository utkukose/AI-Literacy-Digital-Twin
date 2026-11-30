/* An announcement in the language on screen. The English interface shows an
   announcement's English title and text when it has them; otherwise, and in
   Turkish, it shows the ones the announcement was written with. `lang` says
   which language the words are in when it is known. */
export function newsIn(item, lang) {
  if (lang === "en" && item?.title_en && item?.body_en) {
    return { title: item.title_en, body: item.body_en, lang: "en" };
  }
  return { title: item?.title ?? "", body: item?.body ?? "", lang: undefined };
}
