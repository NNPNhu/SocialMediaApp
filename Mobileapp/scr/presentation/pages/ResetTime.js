import React, { useState, useEffect } from 'react';
import { View, FlatList, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import API, { endpoints } from '../../data/API'; // Import API.js và endpoints
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authApis } from '../../data/API'; // Import authApis

const ResetPasswordTimeScreen = () => {
  const [users, setUsers] = useState([]);
  const [searchText, setSearchText] = useState('');
  const [filteredUsers, setFilteredUsers] = useState([]);

  // Lấy danh sách người dùng từ API mà không cần xác thực
  useEffect(() => {
    API.get(endpoints.users) // Gọi API để lấy danh sách người dùng mà không cần xác thực
      .then(response => {
        setUsers(response.data);
        setFilteredUsers(response.data);
      })
      .catch(error => {
        console.error('Lỗi khi lấy dữ liệu người dùng:', error);
      });
  }, []);

  // Lọc người dùng theo search text
  useEffect(() => {
    setFilteredUsers(
      users.filter(user =>
        user.username.toLowerCase().includes(searchText.toLowerCase())
      )
    );
  }, [searchText, users]);

  // Xử lý reset mật khẩu, cần xác thực
  const handleResetPassword = async (userId) => {
    try {
      // Lấy token từ AsyncStorage
      const token = await AsyncStorage.getItem('token');

      if (!token) {
        alert("Bạn cần đăng nhập lại để thực hiện thao tác này!");
        return;
      }

      // Tạo API với token để xác thực
      const api = authApis(token);

      // Gọi API để reset thời gian mật khẩu
      const response = await api.post(endpoints.resettime, { user_id: userId });
      alert(response.data.message);
    } catch (error) {
      console.error('Lỗi khi reset mật khẩu:', error);
      alert("Đã có lỗi xảy ra trong quá trình reset mật khẩu.");
    }
  };

  return (
    <View style={{ flex: 1, padding: 20 }}>
      {/* Phần tìm kiếm */}
      <TextInput
        style={styles.searchbar}
        placeholder="Tìm kiếm người dùng"
        onChangeText={setSearchText}
        value={searchText}
      />

      {/* Danh sách người dùng */}
      <FlatList
        data={filteredUsers}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <View style={styles.userItem}>
            <View style={styles.userInfo}>
              <Text style={styles.username}>{item.username}</Text>
              <Text style={styles.status}>{item.is_active ? 'Active' : 'Inactive'}</Text>
            </View>
            {!item.is_active && (
              <TouchableOpacity
                style={styles.resetButton}
                onPress={() => handleResetPassword(item.id)}
              >
                <Text style={styles.buttonText}>Reset Password</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  searchbar: {
    marginBottom: 10,
    height: 40,
    borderWidth: 1,
    borderColor: '#ccc',
    paddingLeft: 10,
    borderRadius: 5,
  },
  userItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#ccc',
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  username: {
    fontSize: 16,
    marginRight: 10,
  },
  status: {
    fontSize: 14,
    color: '#555',
  },
  resetButton: {
    backgroundColor: '#007BFF',
    padding: 10,
    borderRadius: 5,
  },
  buttonText: {
    color: '#fff',
  },
});

export default ResetPasswordTimeScreen;
