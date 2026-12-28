import React from 'react';
import { StyleSheet, Text, View, type DimensionValue } from 'react-native';
import { DigitalEnvelope, type EnvelopeVisualState } from '@/components/DigitalEnvelope';
import { Icon, type IconName } from '@/components/Icon';
import { LogoMark } from '@/components/Logo';
import { TelcoBadge } from '@/components/TelcoBadge';
import { Float, PopIn } from '@/components/motion';
import type { Palette } from '@/constants/theme';
import { fontFamily } from '@/constants/typography';
import { useThemedStyles, useTheme } from '@/store/theme';
import type { TelcoSupport } from '@/types';

type Piece =
  | { kind: 'telco'; telco: TelcoSupport }
  | { kind: 'coin'; size?: number }
  | { kind: 'bubble'; icon: IconName; tone?: 'default' | 'success' }
  | { kind: 'pill'; icon?: IconName; text: string; tone?: 'default' | 'success' | 'strong' }
  | { kind: 'notice'; title: string; body: string }
  | { kind: 'spark'; size: number };

type Placed = {
  piece: Piece;
  left: DimensionValue;
  top: DimensionValue;
  /** Drift cycle in ms; different values keep the pieces out of step. */
  drift?: number;
  tilt?: number;
};

type Scene = {
  state: EnvelopeVisualState;
  sealed: boolean;
  pieces: Placed[];
};

const SCENES: Scene[] = [
  {
    state: 'idle',
    sealed: false,
    pieces: [
      { piece: { kind: 'telco', telco: 'MTN' }, left: '8%', top: '10%', drift: 3400, tilt: 4 },
      { piece: { kind: 'telco', telco: 'Telecel' }, left: '79%', top: '15%', drift: 3900, tilt: -4 },
      { piece: { kind: 'telco', telco: 'AT' }, left: '11%', top: '68%', drift: 3600, tilt: 3 },
      { piece: { kind: 'coin' }, left: '77%', top: '63%', drift: 3000, tilt: 8 },
      { piece: { kind: 'pill', icon: 'lock', text: 'Number stays private' }, left: '27%', top: '84%', drift: 4200 },
      { piece: { kind: 'spark', size: 6 }, left: '30%', top: '12%' },
      { piece: { kind: 'spark', size: 4 }, left: '66%', top: '8%' },
      { piece: { kind: 'spark', size: 5 }, left: '90%', top: '44%' },
    ],
  },
  {
    state: 'waiting',
    sealed: true,
    pieces: [
      { piece: { kind: 'pill', text: 'GH₵ 100.00', tone: 'strong' }, left: '6%', top: '9%', drift: 3600, tilt: -3 },
      { piece: { kind: 'bubble', icon: 'share' }, left: '80%', top: '12%', drift: 3200, tilt: 5 },
      { piece: { kind: 'bubble', icon: 'clock' }, left: '7%', top: '62%', drift: 3900, tilt: -4 },
      { piece: { kind: 'coin', size: 34 }, left: '82%', top: '60%', drift: 3000, tilt: 10 },
      { piece: { kind: 'pill', icon: 'link', text: 'envlope.onrender.com/…' }, left: '20%', top: '83%', drift: 4400 },
      { piece: { kind: 'spark', size: 5 }, left: '58%', top: '10%' },
      { piece: { kind: 'spark', size: 4 }, left: '33%', top: '28%' },
    ],
  },
  {
    state: 'completed',
    sealed: true,
    pieces: [
      {
        piece: { kind: 'notice', title: 'Envelope claimed', body: 'GH₵ 100.00 paid to their MoMo' },
        left: '9%',
        top: '6%',
        drift: 4600,
      },
      { piece: { kind: 'bubble', icon: 'bell' }, left: '80%', top: '58%', drift: 3300, tilt: 6 },
      { piece: { kind: 'bubble', icon: 'shield' }, left: '7%', top: '62%', drift: 3800, tilt: -5 },
      { piece: { kind: 'pill', icon: 'checkCircle', text: 'Paid', tone: 'success' }, left: '40%', top: '84%', drift: 3500 },
      { piece: { kind: 'spark', size: 6 }, left: '86%', top: '40%' },
      { piece: { kind: 'spark', size: 4 }, left: '22%', top: '48%' },
    ],
  },
];

export const SCENE_COUNT = SCENES.length;

/**
 * The illustration on each onboarding page: the envelope drifting in the
 * middle with the things it touches (wallets, the link, the payout) popping in
 * around it one after another and floating out of step with each other.
 * Re-keyed per page, so every page plays its own entrance.
 */
export function OnboardingScene({ index, envelopeSize }: { index: number; envelopeSize: number }) {
  const scene = SCENES[index] ?? SCENES[0];

  return (
    <View style={StyleSheet.absoluteFill}>
      <View style={styles.center}>
        <PopIn from={0.7} delay={40}>
          <Float amplitude={7} duration={3600}>
            <DigitalEnvelope size={envelopeSize} state={scene.state} sealed={scene.sealed} />
          </Float>
        </PopIn>
      </View>

      {scene.pieces.map((placed, i) => (
        <View
          key={i}
          pointerEvents="none"
          style={[styles.slot, { left: placed.left, top: placed.top }]}
        >
          <PopIn delay={160 + i * 80} from={placed.piece.kind === 'spark' ? 0 : 0.35}>
            <Float
              amplitude={placed.piece.kind === 'spark' ? 3 : 5}
              duration={placed.drift ?? 2600 + i * 300}
              delay={i * 140}
              rotate={placed.tilt ?? 0}
            >
              <PieceView piece={placed.piece} />
            </Float>
          </PopIn>
        </View>
      ))}
    </View>
  );
}

function PieceView({ piece }: { piece: Piece }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  switch (piece.kind) {
    case 'telco':
      return (
        <View style={styles.tile}>
          <TelcoBadge telco={piece.telco} size="lg" />
        </View>
      );
    case 'coin': {
      const size = piece.size ?? 42;
      return (
        <View style={[styles.coin, { width: size, height: size, borderRadius: size / 2 }]}>
          <View
            style={[
              styles.coinInner,
              { width: size - 8, height: size - 8, borderRadius: (size - 8) / 2 },
            ]}
          >
            <Text style={[styles.coinText, { fontSize: size * 0.46 }]}>₵</Text>
          </View>
        </View>
      );
    }
    case 'bubble':
      return (
        <View style={[styles.bubble, piece.tone === 'success' && styles.bubbleSuccess]}>
          <Icon
            name={piece.icon}
            size={19}
            color={piece.tone === 'success' ? colors.success : colors.text}
          />
        </View>
      );
    case 'pill':
      return (
        <View
          style={[
            styles.pill,
            piece.tone === 'success' && styles.pillSuccess,
            piece.tone === 'strong' && styles.pillStrong,
          ]}
        >
          {piece.icon ? (
            <Icon
              name={piece.icon}
              size={14}
              color={piece.tone === 'success' ? colors.success : colors.textSecondary}
              strokeWidth={2.2}
            />
          ) : null}
          <Text
            style={[
              styles.pillText,
              piece.tone === 'success' && { color: colors.success },
              piece.tone === 'strong' && styles.pillTextStrong,
            ]}
            numberOfLines={1}
          >
            {piece.text}
          </Text>
        </View>
      );
    case 'notice':
      return (
        <View style={styles.notice}>
          <LogoMark size={30} />
          <View style={styles.noticeCopy}>
            <View style={styles.noticeTop}>
              <Text style={styles.noticeTitle} numberOfLines={1}>
                {piece.title}
              </Text>
              <Text style={styles.noticeTime}>now</Text>
            </View>
            <Text style={styles.noticeBody} numberOfLines={1}>
              {piece.body}
            </Text>
          </View>
        </View>
      );
    case 'spark':
      return (
        <View
          style={{
            width: piece.size,
            height: piece.size,
            borderRadius: piece.size / 2,
            backgroundColor: colors.primary,
          }}
        />
      );
  }
}

const styles = StyleSheet.create({
  center: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slot: {
    position: 'absolute',
  },
});

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    tile: {
      padding: 4,
      borderRadius: 16,
      backgroundColor: colors.surfaceElevated,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.borderStrong,
    },
    coin: {
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.primary,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.primaryDark,
    },
    coinInner: {
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1.5,
      borderColor: colors.primaryDark,
    },
    coinText: {
      fontFamily: fontFamily.bold,
      color: colors.onPrimary,
      includeFontPadding: false,
    },
    bubble: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surfaceElevated,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.borderStrong,
    },
    bubbleSuccess: {
      backgroundColor: colors.successMuted,
    },
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      height: 32,
      paddingHorizontal: 12,
      borderRadius: 16,
      backgroundColor: colors.surfaceElevated,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.borderStrong,
    },
    pillSuccess: {
      backgroundColor: colors.successMuted,
      borderColor: colors.successMuted,
    },
    pillStrong: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    pillText: {
      fontFamily: fontFamily.semibold,
      fontSize: 12.5,
      color: colors.textSecondary,
    },
    pillTextStrong: {
      color: colors.onPrimary,
      fontFamily: fontFamily.bold,
      fontSize: 13,
    },
    notice: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      width: 250,
      maxWidth: '100%',
      paddingVertical: 10,
      paddingHorizontal: 12,
      borderRadius: 16,
      backgroundColor: colors.surfaceElevated,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.borderStrong,
    },
    noticeCopy: {
      flex: 1,
      gap: 1,
    },
    noticeTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    noticeTitle: {
      fontFamily: fontFamily.semibold,
      fontSize: 13,
      color: colors.text,
      flexShrink: 1,
    },
    noticeTime: {
      fontFamily: fontFamily.medium,
      fontSize: 11,
      color: colors.textMuted,
    },
    noticeBody: {
      fontFamily: fontFamily.regular,
      fontSize: 12,
      color: colors.textSecondary,
    },
  });
