import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';

import { Palette, Radius, Spacing } from '@/config/theme';
import { showAlert } from '@/utils/alerts';

interface ReceiptPickerProps {
  imageUri: string | null;
  onChange: (uri: string | null) => void;
}

export function ReceiptPicker({ imageUri, onChange }: ReceiptPickerProps) {
  const handleTakePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      showAlert(
        'Camera permission needed',
        'Please allow camera access in settings to photograph receipts.'
      );
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.7,
    });

    if (!result.canceled && result.assets[0]) {
      onChange(result.assets[0].uri);
    }
  };

  const handleChooseLibrary = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      showAlert(
        'Photo library permission needed',
        'Please allow photo library access to pick a receipt image.'
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.7,
    });

    if (!result.canceled && result.assets[0]) {
      onChange(result.assets[0].uri);
    }
  };

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>Receipt Photo (Optional)</Text>

      {imageUri ? (
        <View style={styles.previewBox}>
          <Image source={{ uri: imageUri }} style={styles.preview} contentFit="cover" />
          <Pressable style={styles.removeBtn} onPress={() => onChange(null)}>
            <Ionicons name="close-circle" size={24} color={Palette.expense} />
            <Text style={styles.removeText}>Remove receipt</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.actionsRow}>
          <Pressable style={styles.actionBtn} onPress={handleTakePhoto}>
            <Ionicons name="camera-outline" size={20} color={Palette.primary} />
            <Text style={styles.actionText}>Take Photo</Text>
          </Pressable>

          <Pressable style={styles.actionBtn} onPress={handleChooseLibrary}>
            <Ionicons name="images-outline" size={20} color={Palette.primary} />
            <Text style={styles.actionText}>From Gallery</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: Spacing.lg,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: Palette.text,
    marginBottom: 8,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Palette.primary,
    backgroundColor: Palette.secondarySoft,
  },
  actionText: {
    fontSize: 14,
    fontWeight: '600',
    color: Palette.primaryDark,
  },
  previewBox: {
    backgroundColor: Palette.surface,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  preview: {
    width: '100%',
    height: 180,
    borderRadius: Radius.sm,
    backgroundColor: Palette.surfaceMuted,
  },
  removeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingTop: Spacing.sm,
  },
  removeText: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.expense,
  },
});
