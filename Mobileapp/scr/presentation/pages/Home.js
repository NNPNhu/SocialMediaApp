import { ActivityIndicator, FlatList, Image, Text, TouchableOpacity, View, StyleSheet } from "react-native";
import { useState, useEffect } from "react";
import API from '../../data/API';
import { Searchbar } from "react-native-paper";

const HomeScreen = () => {
    const [posts, setPosts] = useState([]); // Danh sách bài viết
    const [users, setUsers] = useState({}); // Lưu trữ thông tin người dùng
    const [comments, setComments] = useState([]); // Danh sách bình luận
    const [loading, setLoading] = useState(false); // Trạng thái tải bài viết
    const [loadingComments, setLoadingComments] = useState(false); // Trạng thái tải bình luận
    const [selectedPostId, setSelectedPostId] = useState(null); // ID của bài viết đang được chọn để hiển thị bình luận
    const [reactions, setReactions] = useState({}); // Lưu trữ phản ứng của người dùng đối với bài viết

    const loadPosts = async () => {
        setLoading(true);
        try {
            let res = await API.get('/posts');
            setPosts(res.data);
            fetchUsers(res.data);
        } catch (error) {
            console.error("Error fetching posts: ", error);
        } finally {
            setLoading(false);
        }
    };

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
        setReactions(prev => {
            const userReactions = prev[postId] || {}; // Lấy danh sách reaction của bài post
            const updatedReactions = { ...userReactions }; // Sao chép object để cập nhật

            if (updatedReactions[type]) {
                updatedReactions[type]--; // Nếu đã bấm trước đó, giảm số lượng
                if (updatedReactions[type] <= 0) {
                    delete updatedReactions[type]; // Nếu số lượng về 0, xóa khỏi danh sách
                }
            } else {
                updatedReactions[type] = (updatedReactions[type] || 0) + 1; // Nếu chưa có, tăng số lượng lên 1
            }

            return { ...prev, [postId]: updatedReactions }; // Cập nhật state reactions
        });
    };

    const renderPost = (post) => {
        const username = users[post.user];
        const postReactions = reactions[post.id] || {}; // Lấy danh sách reaction của bài post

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
                        {/* Hiển thị số lượt reaction bên cạnh icon */}
                        <Text style={styles.reactionText}>
                            {postReactions.heart ? '❤️' : '🤍'} {postReactions.heart || 0}
                        </Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleReaction(post.id, 'haha')}>
                        <Text style={styles.reactionText}>
                            {postReactions.haha ? '😂' : '😀'} {postReactions.haha || 0}
                        </Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleReaction(post.id, 'like')}>
                        <Text style={styles.reactionText}>
                            {postReactions.like ? '👍' : '👎'} {postReactions.like || 0}
                        </Text>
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
            {loading ? (
                <ActivityIndicator size="large" />
            ) : (
                <FlatList
                    data={posts}
                    renderItem={({ item }) => renderPost(item)}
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
    },
});

export default HomeScreen;
