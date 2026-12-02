# Ember 跨書身分盲測

題庫含兩處具體出場。參考答案由 Codex 在呼叫 Ember 前依據本機原文與既有身分表編定，仍待人工複核。Ember 只讀兩部英文作品，可自行搜尋與翻閱相鄰段落。

| 參考判斷 | Ember 同一人 | Ember 不同人 | Ember 證據不足 | 無效 |
|---|---:|---:|---:|---:|
| 同一人 | 9 | 0 | 1 | 0 |
| 不同人 | 0 | 9 | 1 | 0 |
| 證據不足 | 0 | 0 | 10 | 0 |

- 28/30 題與參考答案一致。判成同一人的 9 題中，0 題屬誤合併。
- 95 則引句通過指定作品、段落與實際送給模型的逐字比對。這項檢查不評估推論品質。
- 另外測本機找候選：從 A 出場查全部 35 本，10 題已知正例中，前 15 筆命中指定 B 段落及姓名者 5 題，全部候選涵蓋 8 題。這是嚴格的出場比對，找到同一人物的另一段不計命中。判讀盲測使用固定題目，與候選排序分開評分。
- 正式結果使用 95 次模型回應、223,961 input tokens、42,266 output tokens，按歷史費率估算 US$0.038099，請求時間合計 248.1 秒。重用相同提問的回應按原始用量列入。
- 同一組 case ID 的歷次開發或重跑另有 88 筆請求收據，已知估算 US$0.025133。另有 1 筆費用未知。
- 上述全部請求由第一筆送出到最後一筆收到共 116.3 秒，包含並行與開發間隔。

以下逐題列出 Ember 的原始理由與引文。

### I01　不同人

young Comte de Restaud · Gobseck 1/P002 ↔ Comte de Restaud · Father Goriot 1/P438

參考判斷為「不同人」。Son and father share the title.

A's young Count is Ernest de Restaud, son of the Comtesse de Restaud; B's Comte de Restaud is identified as that Countess's husband, i.e. Ernest's father, not Ernest himself.

- Gobseck · 1/P002 — “M. de Restaud has a mother, a mother who would waste millions of francs; a woman of no birth, a Mlle. Goriot;”
- Gobseck · 1/P002 — “She behaved so badly to her own father, that she certainly does not deserve to have so good a son. The young Count adores her”
- Gobseck · 1/P011 — “Since Ernest de Restaud had appeared at the Hotel de Grandlieu, and he had noticed that Camille felt attracted to the young man”
- Gobseck · 1/P438 — “Ernest de Restaud will come into a fortune to which his title is unquestionable”
- Gobseck · 1/P438 — “his mother the Comtesse de Restaud and his sister and brother”
- Father Goriot · 1/P438 — “Imagine, too, that I had just made some progress with the Comte de Restaud;”
- Father Goriot · 1/P314 — ““M. de Restaud,” said the Countess, introducing her husband to the law student.”

### I02　證據不足

A footman · The Firm of Nucingen 1/P131 ↔ A footman · Paz 2/P028

參考判斷為「證據不足」。Two announcements by footmen.

Both mentions are unnamed generic footmen serving different mistresses/households; no name, distinctive trait, or continuity links them, and no incompatibility rules out the same man in a new post.

- The Firm of Nucingen · 1/P131 — “A footman announced that ‘Mme. la Baronne’s carriage stops the way,’”
- Paz · 2/P028 — “A footman entered, dressed like a minister.”

### I03　同一人

Monsieur Cesar Birotteau · At the Sign of the Cat and Racket 1/P019 ↔ Monsieur Cesar Birotteau · César Birotteau 1/P001

參考判斷為「同一人」。Named Paris perfumer and merchant.

Both identify Monsieur Cesar Birotteau as a perfumer married to 'Madame Cesar'; the B passage equates Madame Cesar with Madame Birotteau, wife of the perfumer near the Place Vendome, matching A's description.

- At the Sign of the Cat and Racket · 1/P019 — “Monsieur Cesar Birotteau, the rich perfumer, and his wife, known as Madame Cesar”
- César Birotteau · 1/P001 — “the wife of Monsieur Cesar Birotteau, a perfumer established near the Place Vendome”
- César Birotteau · 2/P021 — “Madame Cesar appeared to advantage behind the counter.”
- César Birotteau · 2/P021 — “the beautiful Madame Birotteau became a topic among the fashionable young men of the Empire.”
- César Birotteau · 2/P019 — “Cesar, inspired by his love with an excessive ambition, bought the business of “The Queen of Roses” and removed it to a handsome building near the Place Vendome.”

### I04　證據不足

Jacques · Father Goriot 1/P394 ↔ a footman · A Daughter of Eve 8/P109

參考判斷為「證據不足」。Only one servant is given a first name here.

A identifies Jacques as a servant, but B's footman is unnamed and only shown entering for Madame du Tillet; shared role and possible change of employer do not establish that he is Jacques, nor is there an incompatibility.

- Father Goriot · 1/P394 — ““Jacques,” she said to the servant, who appeared immediately, “take this note to M. de Rochefide’s house at half-past seven and ask for the Marquis d’Ajuda. If M. d’Ajuda is there, leave the note without waiting for an answer; if he is not there, bring the note back to me.””
- A Daughter of Eve · 8/P109 — “Madame du Tillet rose to leave the room, for her husband’s words alarmed her. She rang the bell, and a footman entered.”

### I05　不同人

Marquis de Listomere · A Study of Woman 1/P001 ↔ Marquise de Listomere · Madame Firmiani 1/P031

參考判斷為「不同人」。Marquis and marquise.

A's Marquis de Listomere is the husband of the Marquise, whereas B's Marquise de Listomere is the wife addressed as Madame, so the titles and marital relation denote two different people.

- A Study of Woman · 1/P001 — “Married for the last seven years to the Marquis de Listomere, one of those deputies who expect a peerage,”
- Madame Firmiani · 1/P031 — “he said to the Marquise de Listomere, who was on his arm as they entered Madame Firmiani’s salons,”

### I06　證據不足

Maitre Derville · Colonel Chabert 1/P002 ↔ Derville · Gobseck 1/P004

參考判斷為「同一人」。Paris attorney and his practice.

Both passages name a Paris attorney surnamed Derville, but neither supplies a first name, shared client, address, or explicit cross-reference linking the two men; matching surname and occupation alone do not decide identity, and the different scenes show no incompatibility.

- Colonel Chabert · 1/P002 — “where dwelt Maitre Derville, attorney-at-law.”
- Gobseck · 1/P004 — ““My dear Derville, how could you know what I was saying to Camille in a whisper?””
- Gobseck · 1/P009 — “though it may seem improbable that a Paris attorney should speak so familiarly to her, or be so much at home in her house, the fact is nevertheless easily explained.”

### I07　不同人

Mlle. Laure de Rastignac · Lost Illusions 1/P301 ↔ Eugene de Rastignac · Father Goriot 1/P023

參考判斷為「不同人」。Sister and brother.

Laure de Rastignac is Eugene de Rastignac's sister/writing correspondent, not Eugene himself: in Father Goriot her mother tells Eugene that Laure is writing to him.

- Lost Illusions · 1/P301 — “Adrien was holding forth to Mlle. Laure de Rastignac on Rossini”
- Father Goriot · 1/P023 — “Misfortune had accustomed Eugene de Rastignac, for that was his name, to work.”
- Father Goriot · 1/P525 — “Laure is writing to you”
- Father Goriot · 1/P525 — “Oh! yes, dear Eugene, you must succeed.”

### I08　不同人

Mlle. Popinot · Lost Illusions 4/P1233 ↔ M. Anselme Popinot · Cousin Pons 1/P069

參考判斷為「不同人」。Daughter and father.

In A, Mlle. Popinot is explicitly identified as the daughter of M. Anselme Popinot, making the two mentions parent and child rather than the same individual; B's target is that father.

- Lost Illusions · 4/P1233 — “for in 1842 he married Mlle. Popinot, daughter of M. Anselme Popinot, one of the most influential statesmen of the dynasty, deputy and mayor of an arrondissement in Paris.”
- Cousin Pons · 1/P069 — “of which M. Anselme Popinot was for many years the undisputed head, until the Revolution of July plunged him into the very centre of the dynastic movement, as everybody knows.”

### I09　同一人

Rastignac · The Firm of Nucingen 1/P013 ↔ Eugene de Rastignac · Father Goriot 1/P023

參考判斷為「同一人」。The Nucingen conversation recalls the boarding house and Bianchon.

Both passages identify Eugene de Rastignac and connect him to Delphine de Nucingen: in Father Goriot he intends to climb to Delphine de Nucingen, and in The Firm of Nucingen the same Eugene/Rastignac bears Delphine's whims and is scolded by her, showing continuity rather than incompatibility.

- The Firm of Nucingen · 1/P013 — ““Rastignac is the late lamented de Marsay’s direct heir; he will make his way politically as well as socially,” commented Blondet.”
- Father Goriot · 1/P023 — “Misfortune had accustomed Eugene de Rastignac, for that was his name, to work.”
- Father Goriot · 1/P509 — “were to serve as the ladder by which he meant to climb to Delphine de Nucingen.”
- The Firm of Nucingen · 1/P022 — “Eugene was scolded for little nothings from the first; he was in good spirits when Delphine was cheerful”

### I10　同一人

Princesse de Cadignan · The Secrets of the Princess Cadignan 1/P002 ↔ Diane de Maufrigneuse · Modeste Mignon 25/P040

參考判斷為「同一人」。The former duchess takes the title of princess.

In A the Princesse de Cadignan is explicitly the former Duchesse de Maufrigneuse, and A identifies that princess as Diane. In B, Diane de Maufrigneuse is the same Duchesse de Maufrigneuse, described as daughter-in-law of the Prince de Cadignan, matching the Cadignan/Maufrigneuse identity in A.

- The Secrets of the Princess Cadignan · 1/P002 — “the Duchesse de Maufrigneuse, buried in the Princesse de Cadignan”
- The Secrets of the Princess Cadignan · 1/P014 — “it was said that Diane was writing a book. Since her transformation from a queen and beauty to a woman of intellect, the princess had contrived to make a reception in her little house a great honor”
- Modeste Mignon · 25/P040 — “After writing half a dozen lines to the beautiful Diane de Maufrigneuse, and a short hint to Mademoiselle d’Herouville, Eleonore sent the following answer like the lash of a whip through the poet’s lies.”
- Modeste Mignon · 26/P001 — “the Duchesse de Maufrigneuse, daughter-in-law of the Prince de Cadignan”

### I11　同一人

Mme. Delphine de Nucingen · Father Goriot 1/P474 ↔ Delphine de Nucingen · The Firm of Nucingen 1/P051

參考判斷為「同一人」。The banker's wife connected with Rastignac.

Both name Delphine de Nucingen as the wife of Nucingen, described as a great capitalist, with the same Rastignac connection supplied in the surrounding passages.

- Father Goriot · 1/P474 — “her sister, her wealthy sister, Mme. Delphine de Nucingen, the wife of a great capitalist”
- The Firm of Nucingen · 1/P051 — “He felt profoundly humiliated by his community of interests with Delphine de Nucingen”
- The Firm of Nucingen · 1/P020 — “Nucingen makes no bones about admitting that his wife is his fortune”
- The Firm of Nucingen · 1/P020 — “a wife takes a second place in the high-pressure life of a political leader and great capitalist”

### I12　不同人

Madame de Marsay · The Girl with the Golden Eyes 1/P016 ↔ Henri de Marsay · Ferragus 3/P006

參考判斷為「不同人」。The paragraph distinguishes the woman from Henri.

Passage A identifies Henri de Marsay as the son of the woman who becomes Madame de Marsay, so Madame de Marsay and Henri de Marsay are mother and son, not the same individual. Passage B's Henri de Marsay matches the son named in A.

- The Girl with the Golden Eyes · 1/P016 — “Madame de Marsay subsequently married the Marquis de Vordac, but before becoming a marquise she showed very little anxiety as to her son and Lord Dudley.”
- The Girl with the Golden Eyes · 1/P016 — “This Adonis, by name Henri de Marsay, was born in France, when Lord Dudley had just married the young lady, already Henri's mother, to an old gentleman called M. de Marsay.”
- Ferragus · 3/P006 — “"I do not know him personally," replied Henri de Marsay, the spectator of this scene, "but I know that he is Monsieur de Funcal, a rich Portuguese."”

### I13　同一人

Lucien de Rubempré · Lost Illusions 1/P241 ↔ Lucien de Rubempre · Scenes from a Courtesan's Life 1/P031

參考判斷為「同一人」。The texts trace the acquired maternal name.

Both identify Lucien by the adopted maternal name Rubempré/Rubempre, first proposed through Mme. de Bargeton with royal authorization in A and later explained in B as the king's patent restoring his mother's family name, advised by the former Madame de Bargeton.

- Lost Illusions · 1/P241 — “you can call yourself Lucien de Rubempré; I am and always shall be David Séchard.”
- Scenes from a Courtesan's Life · 1/P031 — “Lucien de Rubempre is under the protection of the strongest power of the day--the Church.”
- Lost Illusions · 1/P185 — “She counseled him to take a bold step and renounce his patronymic for the noble name of Rubempré;”
- Scenes from a Courtesan's Life · 1/P014 — “A patent from the king has restored to me that of my mother's family--the Rubempres.”

### I14　證據不足

the postilion · Lost Illusions 4/P555 ↔ the postilion · Ferragus 5/P075

參考判斷為「證據不足」。Carriage drivers in different episodes.

Both mentions are unnamed generic postilions in different novels and scenes, with no name, pronoun continuity, or other distinctive link establishing they are the same individual; occupation alone does not decide identity.

- Lost Illusions · 4/P555 — “all unknown to the postilion, the occupants, and the servant, he managed to slip in among the luggage”
- Ferragus · 5/P075 — “for the postilion, hemmed in by some handcarts, had too much respect for the game to call upon the players to make way for him.”

### I15　證據不足

a messenger · Lost Illusions 4/P689 ↔ A messenger · Father Goriot 1/P1262

參考判斷為「證據不足」。Carrying different letters is compatible with either answer.

Both passages refer only generically to an unnamed messenger delivering to different recipients, with no name or distinctive detail establishing continuity or incompatibility between the two individuals.

- Lost Illusions · 4/P689 — “Dinner was scarcely over when a messenger came from the prefecture with a note addressed to M. Chardon.”
- Father Goriot · 1/P1262 — “A messenger came in at that moment with a letter for Mme. Vauquer, who read it through, and collapsed in her chair.”

### I16　同一人

Abbe Birotteau · The Vicar of Tours 1/P001 ↔ Francois Birotteau · César Birotteau 2/P002

參考判斷為「同一人」。César's clerical brother in Tours.

In the Vicar of Tours, the Abbe Birotteau carries a Gamard boarding deed that names him Francois Birotteau; César Birotteau identifies Francois Birotteau as an ordained priest and vicar of Tours, the same Tours priest as the Abbe.

- The Vicar of Tours · 1/P001 — “Early in the autumn of 1826 the Abbe Birotteau, the principal personage of this history, was overtaken by a shower of rain as he returned home from a friend’s house, where he had been passing the evening.”
- César Birotteau · 2/P002 — “Ordained priest, Francois Birotteau hid himself during the Revolution, and led the wandering life of priests not sworn by the Republic, hunted like wild beasts and guillotined at the first chance.”
- The Vicar of Tours · 3/P072 — “Birotteau drew the fatal stamped paper from his pocket and gave it to Monsieur de Bourbonne, who read it rapidly and soon came upon the following clause:—”
- The Vicar of Tours · 3/P073 — “Whereas a difference exists of eight hundred francs yearly between the price of board paid by the late Abbe Chapeloud and that at which the said Sophie Gamard agrees to take into her house, on the above-named stipulated condition, the said Francois Birotteau”

### I17　不同人

Duc de Langeais · The Duchesse de Langeais 1/P120 ↔ Duchesse de Langeais · Father Goriot 1/P093

參考判斷為「不同人」。Duke and duchess.

The Duc de Langeais is Antoinette's husband/father-in-law line, identified as the man whose eldest son she married, while the Duchesse de Langeais is Antoinette herself, the wife in that marriage; the male and female titled spouses are different individuals.

- The Duchesse de Langeais · 1/P120 — “The Duchesse de Langeais (for that was her name)”
- The Duchesse de Langeais · 1/P120 — “So, Antoinette de Navarreins, at the age of eighteen, came out of the profound solitude in which her girlhood had been spent to marry the Duc de Langeais' eldest son.”
- Father Goriot · 1/P093 — “among the best-dressed women of fashion in Paris--Lady Brandon, the Duchesse de Langeais, the Comtesse de Kergarouet”
- Father Goriot · 1/P093 — “the Marquis de Montriveau, the lover of the Duchesse de Langeais”

### I18　證據不足

Abbe Birotteau · The Vicar of Tours 1/P001 ↔ Monsieur Cesar Birotteau · At the Sign of the Cat and Racket 1/P019

參考判斷為「不同人」。Cleric and his brother the perfumer.

The passages establish different occupations and marital/clerical statuses but do not supply a distinctive familial or biographical link proving they are, or are not, brothers/relatives with the same surname; the searches found no Cesar in A and no Abbe in B.

- The Vicar of Tours · 1/P001 — “Early in the autumn of 1826 the Abbe Birotteau, the principal personage of this history, was overtaken by a shower of rain as he returned home from a friend’s house, where he had been passing the evening.”
- At the Sign of the Cat and Racket · 1/P019 — “Monsieur Cesar Birotteau, the rich perfumer, and his wife, known as Madame Cesar”

### I19　證據不足

the waiter · Lost Illusions 2/P458 ↔ the waiter · Scenes from a Courtesan's Life 1/P729

參考判斷為「證據不足」。Table service supplies no discriminating personal detail.

Neither passage names the waiter or gives a distinctive identifying trait; both refer only by the generic role 'the waiter' in different establishments, so continuity or incompatibility cannot be established.

- Lost Illusions · 2/P458 — “he had taken another seat at Flicoteaux's.”
- Lost Illusions · 2/P458 — “Lucien instantly dropped Daniel's hand, and told the waiter that he would dine at his old place by the counter.”
- Scenes from a Courtesan's Life · 1/P729 — “he took out the Baron's gold piece, and called the waiter by rapping three short raps on the table. The lady at the desk and the waiter examined the coin with a minute care that was not flattering to Contenson”

### I20　同一人

Vicomtesse de Beauseant · The Deserted Woman 1/P037 ↔ Vicomtesse de Beauseant · Father Goriot 1/P086

參考判斷為「同一人」。The vicomtesse's retreat follows the Paris episode.

Both targets bear the identical rare title and name Vicomtesse de Beauseant. A identifies her as a wife separated from her husband and living alone, while B identifies the same titled woman as a wealthy, conspicuous aristocratic figure in Paris; there is no incompatible distinctive detail, and the shared name/title and high social identity connect them.

- The Deserted Woman · 1/P037 — “In the Vicomtesse de Beauseant's position, such a message was likely to arouse keen curiosity; so, although her memory supplied no reason at all that could bring M. de Nueil to her house, she saw no objection to his visit”
- Father Goriot · 1/P086 — “the Vicomtesse de Beauseant was the least likely to refuse. To this lady, therefore, she wrote in the old-fashioned style, recommending Eugene to her; pointing out to her nephew that if he succeeded in pleasing Mme. de Beauseant, the Vicomtesse would introduce him to other relations.”
- The Deserted Woman · 1/P029 — “we could not admit a wife separated from her husband into our society here.”
- Father Goriot · 1/P089 — “she was, by right of her fortune, and the name she bore, one of the most conspicuous figures in that aristocratic world.”

### I21　證據不足

Her maid · The Secrets of the Princess Cadignan 2/P020 ↔ her maid · Paz 2/P083

參考判斷為「證據不足」。The mistresses can be identified but this does not identify the maids.

Both maids are unnamed and identified only by their mistresses, Princess de Cadignan and Clementine. The passages give no personal name, history, or other distinctive detail linking them, and a maid changing employer is possible, so neither sameness nor difference is established.

- The Secrets of the Princess Cadignan · 2/P020 — “Chance never exerted itself to make wiser preparations than those which opened the way to a meeting between d’Arthez and Madame de Cadignan.”
- The Secrets of the Princess Cadignan · 2/P020 — “Her maid had dressed her hair with white heather, adroitly placed among its blond cascades, which were one of the great beauties to which she owed her celebrity.”
- Paz · 2/P083 — ““I’ll go and dress, the day is so fine; and we will all three ride together,” said Clementine, ringing for her maid.”

### I22　證據不足

a bailiff · The Commission in Lunacy 1/P325 ↔ a bailiff · Scenes from a Courtesan's Life 1/P1073

參考判斷為「證據不足」。Legal errands establish a profession.

Both bailiffs are unnamed generic officers in different transactions; no shared name or distinctive identifying detail links them, and the differing scene/task alone does not prove they are different.

- The Commission in Lunacy · 1/P325 — “The Marquis was actually seized by a bailiff at the time when his man-servant had gone to carry the money for the rent to the landlord.”
- Scenes from a Courtesan's Life · 1/P1073 — “Carlos, still disguised as Barker, betook himself to a bailiff whom he could depend on, and instructed him to get the bills brought home to Esther.”
- The Commission in Lunacy · 1/P145 — “the landlord, one Mariast, put in an execution on the furniture in the rooms; that when this execution was carried out in his presence, the Marquis d’Espard helped the bailiff, whom he treated like a man of rank”

### I23　證據不足

a coachman · Father Goriot 1/P368 ↔ the coachman · Madame Firmiani 1/P052

參考判斷為「證據不足」。Different trips alone cannot decide identity.

Both mentions are unnamed generic coachmen in different novels and scenes. One is identified only by powdered hair holding spirited horses for a smart brougham; the other only by sleeping on a hired coach while cursing a tardy customer. No name, distinctive trait, or other continuity links them, and the differing behavior is not incompatible.

- Father Goriot · 1/P368 — “a coachman, with powdered hair, seemed to find it difficult to hold a pair of spirited horses, who stood chafing the bit.”
- Madame Firmiani · 1/P052 — “the coachman was asleep on his box after cursing for the hundredth time his tardy customer.”

### I24　同一人

Henri de Marsay · The Girl with the Golden Eyes 1/P016 ↔ Henri de Marsay · Ferragus 3/P006

參考判斷為「同一人」。Henri in the overlapping Paris circle of the Thirteen.

Both passages explicitly name the identical distinctive full name, Henri de Marsay, with no contradictory age, parentage, or other identifying detail in the second passage.

- The Girl with the Golden Eyes · 1/P016 — “This Adonis, by name Henri de Marsay, was born in France, when Lord Dudley had just married the young lady, already Henri's mother, to an old gentleman called M. de Marsay.”
- Ferragus · 3/P006 — “"I do not know him personally," replied Henri de Marsay, the spectator of this scene, "but I know that he is Monsieur de Funcal, a rich Portuguese."”

### I25　不同人

Duc Georges de Maufrigneuse · The Secrets of the Princess Cadignan 1/P008 ↔ Diane de Maufrigneuse · Modeste Mignon 25/P040

參考判斷為「不同人」。Son and mother.

A identifies Georges as an 18-year-old son of the Duchesse/Princesse de Maufrigneuse; B identifies Diane de Maufrigneuse as a separate beautiful woman, with a distinct given name and no evidence she is Georges. The texts show two different family members rather than one individual.

- The Secrets of the Princess Cadignan · 1/P008 — “although she was the mother of Duc Georges de Maufrigneuse, a young man of eighteen, handsome as Antinous, poor as Job”
- Modeste Mignon · 25/P040 — “After writing half a dozen lines to the beautiful Diane de Maufrigneuse, and a short hint to Mademoiselle d’Herouville, Eleonore sent the following answer like the lash of a whip through the poet’s lies.”

### I26　不同人

Comte de Granville · Scenes from a Courtesan's Life 3/P190 ↔ Marie Eugenie de Granville · A Daughter of Eve 1/P006

參考判斷為「不同人」。Father and daughter.

The A target is the male Comte de Granville, a magistrate/Public Prosecutor. The B target, Marie Eugenie de Granville, is explicitly described as the Comte de Granville's daughter, one of two daughters, so she is his child, not the Comte himself.

- Scenes from a Courtesan's Life · 3/P190 — “"It is a taste dear to all dispensers of justice," said the Comte de Granville, laughing. "They look at the reverse side of every medal."”
- A Daughter of Eve · 1/P003 — “du Tillet had married, in 1831, the daughter of the Comte de Granville, one of the greatest names in the French magistracy”
- A Daughter of Eve · 1/P006 — “Marie-Angelique and Marie Eugenie de Granville reached the period of their marriage--the first at eighteen, the second at twenty years of age”

### I27　不同人

Baron de Nucingen · The Firm of Nucingen 1/P342 ↔ Delphine de Nucingen · Father Goriot 1/P509

參考判斷為「不同人」。Banker and his wife.

B explicitly makes Delphine the wife of the Baron de Nucingen: the second daughter married 'a Baron de Nucingen' and 'her name is Delphine.' A also refers to the Baron's separate wife. They are spouses, not the same person.

- The Firm of Nucingen · 1/P342 — “The Baron de Nucingen felt a lively regard for the d’Aldrigger family; he was prepared, if things went amiss, to cover the Baroness’ account with his best securities, to wit, some shares in the argentiferous lead-mines, but the application must come from the lady.”
- The Firm of Nucingen · 1/P344 — “He is in Belgium. His wife is petitioning for a separation of her property; but he had gone to see if he can arrange with some bankers to see him through.”
- Father Goriot · 1/P509 — “were to serve as the ladder by which he meant to climb to Delphine de Nucingen.”
- Father Goriot · 1/P455 — ““Didn’t the second daughter marry a banker with a German name?” the Vicomtesse asked, turning to Mme. de Langeais, “a Baron de Nucingen? And her name is Delphine, is it not?”

### I28　同一人

Horace Bianchon · Father Goriot 1/P239 ↔ Horace Bianchon · Lost Illusions 2/P335

參考判斷為「同一人」。Named medical student and hospital career.

Both passages give the full name Horace Bianchon and place him on a continuous medical career path: a medical student in A, progressing to house-student at the Hotel-Dieu and later eminence in B, with no incompatibility.

- Father Goriot · 1/P239 — ““Is dinner ready?” cried Horace Bianchon, a medical student, and a friend of Rastignac’s; “my stomach is sinking _usque ad talones_.””
- Lost Illusions · 2/P335 — “One among those who still survive was Horace Bianchon, then a house-student at the Hotel-Dieu; later, a shining light at the Ecole de Paris, and now so well known that it is needless to give any description of his appearance, genius, or character.”

### I29　證據不足

a priest · The Atheist's Mass 1/P026 ↔ a priest · Father Goriot 1/P1811

參考判斷為「證據不足」。Illness in one account gives no bridge to the other.

Both mentions are of unnamed priests with no shared name or distinctive identifying detail: A is identified only by a diseased knee-bone and a recommendation from the Duchesse d'Angouleme, while B is identified only by watching the dead body and funeral payment. No evidence confirms or excludes that they could be the same person.

- The Atheist's Mass · 1/P026 — “I went to see a priest who has a diseased knee-bone, and to whom the Duchesse d'Angouleme did me the honor to recommend me,”
- Father Goriot · 1/P1811 — “They went out to find a priest to watch that night with the dead.”
- Father Goriot · 1/P1811 — “the priest watched at the foot.”
- Father Goriot · 1/P1812 — “Rastignac had already been obliged to pay the priest.”

### I30　證據不足

the porter · Lost Illusions 2/P174 ↔ the porter · Father Goriot 1/P547

參考判斷為「證據不足」。Occupational mentions without a distinctive personal link.

Both porters are unnamed and identified only by the generic occupation; the passages give different employers/locations but no distinctive name or other continuity detail, and a change of employer or scene alone does not establish or exclude identity.

- Lost Illusions · 2/P174 — “but the porter would not allow him to go up to her rooms”
- Father Goriot · 1/P547 — “Rastignac, meaning to give the porter a tip, felt in his pockets and found nothing.”
- Father Goriot · 1/P540 — “Just then a porter from the Messageries Royales appeared at the door of the room”

