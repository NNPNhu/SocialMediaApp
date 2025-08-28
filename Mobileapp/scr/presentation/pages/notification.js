import React, { useState, useEffect } from 'react';
import { Text, View, FlatList, ActivityIndicator, StyleSheet, Image, RefreshControl } from 'react-native';
import API from '../../data/API'; // Import API và endpoints từ file

const NotificationScreen = () => {
  const [notifications, setNotifications] = useState([]); // Lưu thông báo
  const [loading, setLoading] = useState(true); // Trạng thái tải
  const [error, setError] = useState(null); // Quản lý lỗi
  const [refreshing, setRefreshing] = useState(false); // Trạng thái refresh (kéo để reload)

  // Hàm lấy thông báo từ API
  const fetchNotifications = async () => {
    setLoading(true);  // Hiển thị loading khi bắt đầu
    try {
      const response = await API.get('/notifications');
      setNotifications(response.data);
      setLoading(false); // Tắt trạng thái loading sau khi nhận được dữ liệu
    } catch (err) {
      console.error('Lỗi khi lấy thông báo:', err);
      setError('Không thể lấy thông báo. Vui lòng thử lại.');
      setLoading(false);
    }
  };

  // Hàm reload lại khi kéo xuống
  const onRefresh = async () => {
    setRefreshing(true); // Hiển thị trạng thái refresh
    await fetchNotifications();  // Gọi lại hàm lấy thông báo
    setRefreshing(false); // Tắt trạng thái refresh khi hoàn thành
  };

  // Hàm để so sánh 2 ngày với độ chính xác đến giây
  const compareDates = (date1, date2) => {
    // Chuyển đổi thành timestamp rồi làm tròn đến giây
    const date1Rounded = new Date(date1).setMilliseconds(0);
    const date2Rounded = new Date(date2).setMilliseconds(0);

    return date1Rounded !== date2Rounded; // So sánh 2 timestamp
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  // Nếu đang tải, hiển thị ActivityIndicator (loading spinner)
  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#0000ff" />
      </View>
    );
  }

  // Nếu có lỗi, hiển thị thông báo lỗi
  if (error) {
    return (
      <View style={styles.centered}>
        <Text>{error}</Text>
      </View>
    );
  }

  // Hiển thị danh sách thông báo
  return (
    <View style={styles.container}>
      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => {
          const showUpdatedDate = compareDates(item.created_date, item.updated_date);  // Kiểm tra nếu ngày updated_date khác với created_date
          return (
            <View style={styles.notificationItem}>
              <Text style={styles.title}>{item.title}</Text>
              <Text>{item.content}</Text>
              {item.image && (
                <Image
                  source={{ uri: item.image }}
                  style={styles.notificationImage}
                />
              )}
              <Text style={styles.date}>{`Đăng vào: ${new Date(item.created_date).toLocaleString()}`}</Text>
              {showUpdatedDate && (
                <Text style={styles.date}>{`Updated at: ${new Date(item.updated_date).toLocaleString()}`}</Text>
              )}
            </View>
          );
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}  // Kiểm tra xem đang trong trạng thái refresh không
            onRefresh={onRefresh}    // Gọi lại hàm fetch khi người dùng kéo xuống
            colors={['#9Bd35A', '#689F38']}  // Màu sắc của vòng tròn spinner
          />
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 10,
    backgroundColor: '#fff',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationItem: {
    padding: 15,
    borderBottomWidth: 1,
    borderColor: '#ddd',
    marginBottom: 20,
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'left',  // Giữ title không căn giữa
    marginBottom: 10,
  },
  content: {
    textAlign: 'left',  // Giữ nội dung không căn giữa
    marginBottom: 10,
  },
  date: {
    fontSize: 12,
    color: '#777',
    marginTop: 5,
    textAlign: 'left',  // Giữ ngày không căn giữa
  },
  notificationImage: {
    width: 250,  // Hình ảnh lớn hơn
    height: 150,  // Hình ảnh lớn hơn
    marginVertical: 10,
    borderRadius: 8,
    resizeMode: 'cover',  // Giúp hình ảnh căn chỉnh tốt hơn
    alignSelf: 'center',  // Căn giữa hình ảnh
  },
});

export default NotificationScreen;  // Default export
