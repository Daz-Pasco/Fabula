const words = `
a about after all also am an and any are as at be been before being but by can
could describe did do does during each explain find for from get give had has
have he her him his how i if in into is it its list me more most my no not of
on or our out quote say she should show so some such summarise summarize tell
than that the their them then there these they this those to up was we were what
when where which while who whom whose why will with would you your
ad agli ai al alla alle allo anche c che chi ci cita ci coi col come con cosa
cui d da dagli dai dal dalla dalle dallo degli dei del dell della delle dello
descrivi di dimmi dove dopo durante e ed elenca era erano essere fa fino fra fu
gli ha hanno ho il io l la le lei lo loro lui ma mi mia mio ne negli nei nel
nell nella nelle nello non o ogni per perche piu prima puoi qual quale quali
quando quanta quante quanti quanto quel quella quelle quelli quello questa queste
questi questo qui racconta riassumi s se si sia sono spiega spiegami su sugli sui
sul sull sulla sulle sullo suo sua sue suoi t te ti tra trova tu tutti tutto un
una uno v vi
`;

export const commonWords = new Set(words.trim().split(/\s+/));
