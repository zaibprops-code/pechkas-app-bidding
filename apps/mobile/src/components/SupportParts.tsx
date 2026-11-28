import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { DuoIcon } from './DuoIcon';
import { Icon } from './Icon';
import { Press } from './Press';
import { TradeTile } from '../customer/bits';
import { boldParts } from '../help';
import { useLists } from '../lists';
import { colour, font } from '../theme';

/**
 * Pieces Help and Support share (A139): a job as a row with its picture,
 * and an answer with the buttons it names in bold.
 */

/** office_jobs() and my_reports() name the trade; its picture is found by the trade's key. */
export function useTradeSlug(): (name: string | null) => string | null {
  const lists = useLists();
  return (name) => (name ? lists?.trades.find((t) => t.name === name)?.slug ?? null : null);
}

/** A job with its picture, name and how it stands. Without a trade: a message bubble. */
export function JobRow({ trade, title, line, onPress, last = false, right, lines }: { trade: string | null; title: string; line: string; onPress: () => void; last?: boolean; right?: ReactNode; /** At most this many lines of `line` (a message in the inbox). */ lines?: number }) {
  const slugOf = useTradeSlug();
  const slug = slugOf(trade);
  return (
    <Press onPress={onPress} accessibilityRole="button" accessibilityLabel={`${title}, ${line}`} sink={0.985} style={[s.row, !last && s.rule]}>
      {slug ? (
        <TradeTile trade={slug} job={title} size={48} />
      ) : (
        <View style={s.noJob}>
          <DuoIcon name="chat" size={24} />
        </View>
      )}
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text style={s.title}>{title}</Text>
        <Text style={s.line} numberOfLines={lines}>
          {line}
        </Text>
      </View>
      {right ?? <Icon name="chevronRight" size={18} color="#9aa1a6" strokeWidth={2.2} />}
    </Press>
  );
}

/** An answer from Help, with the buttons it names in bold. */
export function AnswerText({ text }: { text: string }) {
  return (
    <Text style={s.answer}>
      {boldParts(text).map((p, i) =>
        p.bold ? (
          <Text key={i} style={s.bold}>
            {p.text}
          </Text>
        ) : (
          p.text
        ),
      )}
    </Text>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 72, paddingVertical: 10 },
  rule: { borderBottomWidth: 1, borderBottomColor: colour.rule },
  noJob: { width: 48, height: 48, borderRadius: 16, backgroundColor: colour.canvas, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: font.displayBold, fontSize: 15, lineHeight: 20, color: colour.ink },
  line: { fontFamily: font.body, fontSize: 13, lineHeight: 18, color: colour.steel },
  answer: { fontFamily: font.body, fontSize: 14.5, lineHeight: 22, color: colour.inkSoft },
  bold: { fontFamily: font.displayBold, color: colour.ink },
});
