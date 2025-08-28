import React from 'react';
import { View, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';

const AdminScreen = () => {
  const url = "http://192.168.1.6:8000/admin/";

  const injectedJavaScript = `
    const style = document.createElement('style');
    style.innerHTML = 'body { overflow-x: auto !important; }';
    document.head.appendChild(style);
  `;

  return (
    <View style={{ flex: 1 }}>
      <WebView 
        source={{ uri: url }} 
        style={styles.webview} 
        javaScriptEnabled={true}
        injectedJavaScript={injectedJavaScript}  // Tiêm CSS để đảm bảo cuộn ngang
        scrollEnabled={true}  // Bật cuộn cho WebView
      />
    </View>
  );
};

const styles = StyleSheet.create({
  webview: {
    flex: 1,
  },
});

export default AdminScreen;
