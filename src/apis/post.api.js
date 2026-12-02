import { url } from "./socket"
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useToken } from "../store/useStore"
import { Alert } from "react-native";

export const POST_URL = `${url}/post`

const getPosts = async (cursor) => {
    const { accessToken } = useToken.getState()
    const httpCall = await fetch(`${POST_URL}/posts?cursor=${cursor}`, {
        headers: {
            Authorization: "Bearer " + accessToken
        }
    })
    const res = await httpCall.json()
    return res
}
export const useInfinitePosts = ({ enabled = false }) => {
    return useInfiniteQuery({
        enabled: enabled,
        queryKey: ["posts"],
        queryFn: ({ pageParam = undefined }) => getPosts(pageParam),
        getNextPageParam: (lastPage) => lastPage.nextPageCursor || undefined,
        onError: (err) => {
            console.log(err)
        },
    });
};

const getsearchPosts = async (text, cursor) => {
    const { accessToken } = useToken.getState()
    const params = new URLSearchParams({
        cursor: String(cursor ?? ''),
        text: text ?? '',
    });
    const httpCall = await fetch(`${POST_URL}/posts/search?${params.toString()}`, {
        headers: {
            Authorization: "Bearer " + accessToken
        }
    })
    const res = await httpCall.json()
    return res
}
export const useInfiniteSearchPosts = ({ enabled = false, text }) => {
    return useInfiniteQuery({
        enabled: enabled,
        queryKey: ["posts", "search", text],
        queryFn: ({ pageParam = undefined }) => getsearchPosts(text, pageParam),
        getNextPageParam: (lastPage) => lastPage.nextPageCursor || undefined,
        onError: (err) => {
            console.log(err)
        },
    });
};


const createPost = async (text, images) => {
    const { accessToken } = useToken.getState()
    const httpCall = await fetch(`${POST_URL}/post`, {
        method: "POST",
        headers: {
            Authorization: "Bearer " + accessToken,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ text: text, numImages: images.length })
    })
    const res = await httpCall.json()
    if (res.success) {
        for (const [index, item] of images.entries()) {
            const formData = new FormData()
            formData.append("file", { uri: item.uri, name: `${res.data.images[index].unid}.jpg`, type: "image/jpeg" })
            formData.append("api_key", res.data.apiKey)
            formData.append("signature", res.data.images[index].signature)

            formData.append("timestamp", res.data.timestamp.toString())
            formData.append("folder", "posts")
            formData.append("public_id", `${res.data._id}-${res.data.images[index].unid}`)

            const cloudRes = await fetch(`https://api.cloudinary.com/v1_1/${res.data.cloudName}/image/upload`, {
                method: "POST",
                body: formData,
            })
        }
        return res.data
    }
}
export const useCreatePost = () => {
    const queryClient = useQueryClient()
    return useMutation({
        mutationKey: ["posts"],
        mutationFn: ({ text, images }) => createPost(text, images),
        onSuccess: (data) => {
            const { timestamp, apiKey, cloudName, ...rest } = data
            queryClient.setQueryData(["posts"], (prev) => {
                if (!prev) {
                    return {
                        pages: [{ posts: [{ ...rest, images: rest.images.map(i => i.unid) }], nextPageCursor: null }],
                        pageParams: [],
                    };
                }
                const firstPage = prev.pages[0];
                const exists = firstPage.posts.some(post => post._id === data._id);

                if (exists) {
                    return prev;
                }
                const updatedFirstPage = {
                    ...firstPage,
                    posts: [{ ...rest, images: rest.images.map(i => i.unid) }, ...firstPage.posts],
                };

                return {
                    ...prev,
                    pages: [updatedFirstPage],
                };
            });
        },
        onError: (err) => {
            console.log(err)
            Alert.alert(JSON.stringify(err))
        }
    })
};


const getUserPosts = async (cursor, userId) => {
    const { accessToken } = useToken.getState()
    const httpCall = await fetch(`${POST_URL}/posts/user/${userId}/?cursor=${cursor}`, {
        headers: {
            Authorization: "Bearer " + accessToken
        }
    })
    const res = await httpCall.json()
    return res
}
export const useInfiniteUserPosts = ({ userId, enabled = true }) => {
    return useInfiniteQuery({
        queryKey: ["posts", "user", userId],
        queryFn: ({ pageParam = undefined }) => getUserPosts(pageParam, userId),
        getNextPageParam: (lastPage) => lastPage.nextPageCursor || undefined,
        enabled: enabled && !!userId,
        onError: (err) => {
            Alert.alert("user posts");
        },
    });
};


const getComments = async (cursor, postId) => {
    const { accessToken } = useToken.getState()
    const httpCall = await fetch(`${POST_URL}/comment/${postId}/?cursor=${cursor}`, {
        headers: {
            Authorization: "Bearer " + accessToken
        }
    })
    const res = await httpCall.json()
    return res
}
export const useInfiniteComments = ({ postId, enabled = true }) => {
    return useInfiniteQuery({
        queryKey: ["comments", postId],
        queryFn: ({ pageParam = undefined }) => getComments(pageParam, postId),
        getNextPageParam: (lastPage) => lastPage.nextPageCursor || undefined,
        enabled: enabled && !!postId,
        onError: (err) => {
            Alert.alert("user posts")
            console.log(err)
        },
        onSettled: (data) => {
        }
    });
};


const createComment = async (text, images, postId, isForAComment) => {
    const { accessToken } = useToken.getState()
    const httpCall = await fetch(`${POST_URL}/post/${postId}`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + accessToken
        },
        body: JSON.stringify({ text: text, numImages: images.length, isForAComment: isForAComment })
    })
    const res = await httpCall.json()
    if (res.success) {
        for (const [index, item] of images.entries()) {
            const formData = new FormData()
            formData.append("file", { uri: item.uri, name: `${res.data.images[index].unid}.jpg`, type: "image/jpeg" })
            formData.append("api_key", res.data.apiKey)
            formData.append("signature", res.data.images[index].signature)

            formData.append("timestamp", res.data.timestamp.toString())
            formData.append("folder", "posts")
            formData.append("public_id", `${res.data._id}-${res.data.images[index].unid}`)

            const cloudRes = await fetch(`https://api.cloudinary.com/v1_1/${res.data.cloudName}/image/upload`, {
                method: "POST",
                body: formData,
            })
        }
        return res.data
    }
}
export const useCreateComment = ({ postId, enabled = true }) => {
    const queryClient = useQueryClient()
    return useMutation({
        enabled: enabled,
        mutationKey: ["comments", postId],
        mutationFn: ({ text, images, postId, isForAComment }) => createComment(text, images, postId, isForAComment),
        onSuccess: async (data) => {
            queryClient.setQueryData(["comments", postId], (prev) => {
                if (!prev) {
                    return {
                        pages: [{ comments: [data], nextPageCursor: null }],
                        pageParams: [],
                    };
                }
                const firstPage = prev.pages[0];
                const exists = firstPage.comments.some(post => post._id === data._id);

                if (exists) {
                    return prev;
                }
                const updatedFirstPage = {
                    ...firstPage,
                    comments: [data, ...firstPage.comments],
                };

                return {
                    ...prev,
                    pages: [updatedFirstPage, ...prev.pages.slice(1)],
                };
            });

            if (!isForAComment) {
                await queryClient.cancelQueries(["posts"]);
                // const previousData = queryClient.getQueryData(["posts"]);
                queryClient.setQueryData(["posts"], (prev) => {
                    if (!prev) return prev;
                    return {
                        ...prev,
                        pages: prev.pages.map((page) => ({
                            ...page,
                            posts: page.posts.map((post) =>
                                post._id === postId
                                    ? { ...post, commentsCount: post.commentsCount + 1 }
                                    : post
                            ),
                        })),
                    };
                });
                // return { previousData };
            }
        },

        onError: (err, variables, context) => {
            console.log(err)
            // queryClient.setQueryData(["posts"], context.previousData);
        },

        // onSettled: () => {
        //     queryClient.invalidateQueries(["posts"]);
        // },
    })
};


const likeComment = async (commentId) => {
    const { accessToken } = useToken.getState()
    const httpCall = await fetch(`${POST_URL}/comment/${commentId}/like`, {
        method: "POST",
        headers: {
            Authorization: "Bearer " + accessToken
        }
    })
    const res = await httpCall.json()
    return res
}
export const useLikeComment = ({ postId }) => {
    const queryClient = useQueryClient()
    return useMutation({
        mutationKey: ["comments", postId],
        mutationFn: (commentId) => likeComment(commentId),
        onMutate: async (commentId) => {
            // await queryClient.cancelQueries(["posts"]);
            // const previousPosts = queryClient.getQueryData(["posts"]);
            queryClient.setQueryData(["comments", postId], (prev) => {
                if (!prev) return prev;
                return {
                    ...prev,
                    pages: prev.pages.map((page) => ({
                        ...page,
                        comments: page.comments.map((comment) =>
                            comment._id === commentId
                                ? {
                                    ...comment,
                                    isLiked: !comment.isLiked,
                                    likesCount: !comment.isLiked ? comment.likesCount + 1 : comment.likesCount - 1
                                }
                                : comment
                        ),
                    })),
                };
            });
            // return { previousPosts }
        },
        onError: (err, commentId, context) => {
            console.log(err, commentId)
            if (context?.previousPosts) {
                queryClient.setQueryData(["posts"], context.previousPosts);
            }
        }
    })
};


const likePost = async (postId) => {
    const { accessToken } = useToken.getState()
    const httpCall = await fetch(`${POST_URL}/post/${postId}/like`, {
        method: "POST",
        headers: {
            Authorization: "Bearer " + accessToken
        }
    })
    const res = await httpCall.json()
    console.log(res)
    return res
}
export const useLikePost = () => {
    const queryClient = useQueryClient()
    return useMutation({
        mutationKey: ["posts"],
        mutationFn: (postId) => likePost(postId),
        onMutate: async (postId) => {
            await queryClient.cancelQueries(["posts"]);
            const previousPosts = queryClient.getQueryData(["posts"]);
            queryClient.setQueriesData({ queryKey: ["posts"] }, (prev) => {
                if (!prev?.pages) return prev;
                return {
                    ...prev,
                    pages: prev.pages.map((page) => ({
                        ...page,
                        posts: page.posts?.map((post) =>
                            post._id === postId
                                ? {
                                    ...post,
                                    isLiked: !post.isLiked,
                                    likesCount: !post.isLiked ? post.likesCount + 1 : post.likesCount - 1
                                }
                                : post
                        ),
                    })),
                };
            });
            return { previousPosts }
        },
        onError: (err, postId, context) => {
            console.log(err, postId)
            if (context?.previousPosts) {
                queryClient.setQueryData(["posts"], context.previousPosts);
            }
        }
    })
};


const deletePost = async (postId) => {
    const { accessToken } = useToken.getState()
    const httpCall = await fetch(`${POST_URL}/post/${postId}/delete`, {
        method: "DELETE",
        headers: {
            Authorization: "Bearer " + accessToken
        }
    })
    const res = await httpCall.json()
    return res
}
export const useDeletePost = (postId) => {
    const queryClient = useQueryClient()
    return useMutation({
        mutationKey: ["posts"],
        mutationFn: () => deletePost(postId),
        onSuccess: () => {
            queryClient.setQueryData(["posts"], (prev) => {
                const firstPage = prev.pages[0];
                const updatedFirstPage = {
                    ...firstPage,
                    posts: firstPage.posts.filter(i => i._id !== postId),
                };
                return {
                    ...prev,
                    pages: [updatedFirstPage],
                };
            });
        },
        onError: (err) => {
            console.log(err)
            Alert.alert(JSON.stringify(err))
        }
    })
};

