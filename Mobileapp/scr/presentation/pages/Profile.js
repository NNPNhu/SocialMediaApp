import AsyncStorage from "@react-native-async-storage/async-storage";
import { useNavigation } from "@react-navigation/native";
import { useContext, useState, useEffect } from "react";
import { ActivityIndicator, FlatList, Image, Text, TouchableOpacity, View, StyleSheet } from "react-native";
import { Button, Searchbar } from "react-native-paper";
import { MyDispatchContext, MyUserContext } from "../../data/MyUserContext";

import API from '../../data/API';


const UserProfile = () => {
    const user_loggin = useContext(MyUserContext);
    const dispatch = useContext(MyDispatchContext)
    const nav = useNavigation();

    console.info("===");
    console.info(user_loggin);

    const logout = async () => {
        await AsyncStorage.removeItem('token');

        dispatch({ "type": "logout" });

        nav.navigate("index");
    }


    const [posts, setPosts] = useState([]); // Danh sách bài viết
    const [users, setUsers] = useState({}); // Lưu trữ thông tin người dùng
    const [comments, setComments] = useState([]); // Danh sách bình luận
    const [loading, setLoading] = useState(false); // Trạng thái tải bài viết
    const [loadingComments, setLoadingComments] = useState(false); // Trạng thái tải bình luận
    const [selectedPostId, setSelectedPostId] = useState(null); // ID của bài viết đang được chọn để hiển thị bình luận
    const [reactions, setReactions] = useState({}); // Lưu trữ phản ứng của người dùng đối với bài viết
    // Hàm load bài viết
    // const loadPosts = async () => {
    //     setLoading(true);
    //     try {
           
    //         const response = await API.get('/users/profile/', {
    //             headers: {
    //                 Authorization: `Bearer ${token}`, // Đặt Bearer token trong headers
    //             },
    //         });
    //         if (response && response.data && response.data.posts) {
    //             setPosts(response.data.posts); // Cập nhật danh sách bài viết
    //             await fetchUsers(response.data.posts); // Lấy thông tin người dùng
    //         } else {
    //             console.error('No posts data in the response');
    //         }
    //     } catch (error) {
    //         console.error("Lỗi khi gọi API posts: ", error.response?.status, error.response?.data);
    //     } finally {
    //         setLoading(false);
    //     }
    // };
    const loadPosts = async () => {
        const token = await AsyncStorage.getItem('token'); // Lấy token từ AsyncStorage
        if (!token) {
            console.error("Không tìm thấy token!");
            return;
        }
    
        setLoading(true);
        try {
            // Gửi yêu cầu lấy thông tin người dùng từ API
            const response = await API.get('/users/profile', {
                headers: {
                    Authorization: `Bearer ${token}`, // Đảm bảo token hợp lệ trong header
                },
            });
    
            // Kiểm tra xem phản hồi có tồn tại và đúng định dạng không
            if (response && response.data) {
                console.log("Dữ liệu API: ", response.data);  // In ra dữ liệu để kiểm tra
                if (response.data.posts) {
                    setPosts(response.data.posts);  // Cập nhật bài viết từ dữ liệu trả về
                    await fetchUsers(response.data.posts);  // Lấy thông tin người dùng từ các bài viết
                } else {
                    console.error('Không có dữ liệu bài viết trong phản hồi.');
                }
            } else {
                console.error('Không có dữ liệu từ API.');
            }
        } catch (error) {
            // Xử lý lỗi trong trường hợp API trả về lỗi
            if (error.response) {
                console.error("Lỗi khi gọi API posts: ", error.response.status, error.response.data);
            } else {
                console.error("Lỗi kết nối API hoặc không có phản hồi.");
            }
        } finally {
            setLoading(false);
        }
    };
    

    // Hàm lấy thông tin người dùng từ API
    const fetchUsers = async (postsData) => {
        let userIds = [...new Set(postsData.map(post => post.user))];
        try {
            for (let userId of userIds) {
                let res = await API.get(`/users/get-user/${userId}`);
                setUsers(prev => ({ ...prev, [userId]: res.data.username }));
            }
        } catch (error) {
            console.error("Error fetching users: ", error);
        }
    };
    // Hàm load các bình luận của bài viết
    const loadComments = async (postId) => {
        setLoadingComments(true);
        try {
            let res = await API.get(`/posts/${postId}/comments/`);
            setComments(res.data);
        } catch (error) {
            console.error("Error fetching comments: ", error);
        } finally {
            setLoadingComments(false);
        }
    };
    // Hàm xử lý khi ấn vào bài viết để hiển thị bình luận
    const handlePostPress = (postId) => {
        if (selectedPostId === postId) {
            setSelectedPostId(null);
            setComments([]);
        } else {
            setSelectedPostId(postId);
            loadComments(postId);
        }
    };

    const handleReaction = (postId, type) => {
        setReactions(prev => ({
            ...prev,
            [postId]: { ...prev[postId], [type]: (prev[postId]?.[type] || 0) + 1 }
        }));
    };
    // Hiển thị giao diện bài post
    const renderPost = (post) => {
        const username = users[post.user];
        const postReactions = reactions[post.id] || {};

        return (
            <View style={styles.postContainer} key={post.id}>
                <Text style={styles.username}>{username}</Text>
                <Text style={styles.title}>{post.title}</Text>
                {post.image && <Image source={{ uri: post.image }} style={styles.image} />}
                <Text>{post.content}</Text>
                <Text>{`Created at: ${new Date(post.created_date).toLocaleString()}`}</Text>

                {/* Phần hiển thị phản ứng (reaction) */}
                <View style={styles.reactionContainer}>
                    <TouchableOpacity onPress={() => handleReaction(post.id, 'heart')}>
                        <Text style={styles.reactionText}>❤️ {postReactions.heart || 0}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleReaction(post.id, 'haha')}>
                        <Text style={styles.reactionText}>😂 {postReactions.haha || 0}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleReaction(post.id, 'like')}>
                        <Text style={styles.reactionText}>👍 {postReactions.like || 0}</Text>
                    </TouchableOpacity>
                </View>

                {/* Nút hiển thị/ẩn bình luận */}
                <TouchableOpacity onPress={() => handlePostPress(post.id)}>
                    <Text style={styles.viewCommentsText}>{selectedPostId === post.id ? 'Hide Comments' : 'View Comments'}</Text>
                </TouchableOpacity>

                {/* Hiển thị danh sách bình luận */}
                {selectedPostId === post.id && loadingComments ? (
                    <ActivityIndicator size="small" />
                ) : (
                    <FlatList
                        data={comments}
                        renderItem={({ item }) => (
                            <View style={styles.commentContainer} key={item.id}>
                                <Text>{item.user.username}: {item.content}</Text>
                                <Text style={styles.commentDate}>{new Date(item.created_date).toLocaleString()}</Text>
                            </View>
                        )}
                        keyExtractor={item => item.id.toString()}
                    />
                )}
            </View>
        );
    };

    useEffect(() => {
        loadPosts();
    }, []);

    return (
        <View style={styles.container}>
            <Text style={styles.subject}>Chào {user_loggin.username}</Text>
            <Button onPress={logout} style={styles.margin} mode="outlined">Đăng xuất</Button>
            {loading ? (
                <ActivityIndicator size="large" />
            ) : (
                <FlatList
                    data={posts}
                    renderItem={({ item }) => renderPost(item)}  // Gọi hàm renderPost để hiển thị bài viết
                    keyExtractor={item => item.id.toString()}
                />
            )}
        </View>

    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 10,
        backgroundColor: '#fff',
    },
    postContainer: {
        marginBottom: 20,
        padding: 15,
        backgroundColor: '#f9f9f9',
        borderRadius: 8,
    },
    username: {
        fontWeight: 'bold',
        fontSize: 16,
    },
    title: {
        fontSize: 18,
        marginVertical: 5,
    },
    image: {
        width: '100%',
        height: 200,
        borderRadius: 8,
        marginVertical: 10,
    },
    reactionContainer: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        marginVertical: 10,
    },
    reactionText: {
        fontSize: 18,
    },
    viewCommentsText: {
        color: 'blue',
        marginTop: 10,
    },
    commentContainer: {
        padding: 10,
        marginTop: 10,
        backgroundColor: '#e9e9e9',
        borderRadius: 8,
    },
    commentDate: {
        fontSize: 12,
        color: '#555',
    }, subject: {
        fontSize: 30,
        fontWeight: "bold",
        textAlign: "center",
        color: "orange"
    },

});
export default UserProfile;