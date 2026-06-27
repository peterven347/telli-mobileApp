import { ToastAndroid } from "react-native";
import { url } from "./socket"
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { usePostData, useToken } from "../store/useStore"
import { Alert } from "react-native";

export const POST_URL = `${url}/post`

const getPosts = async (cursor) => {
    const { accessToken } = useToken.getState()
    const httpCall = await fetch(`${POST_URL}/post?cursor=${cursor}`, {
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
            Alert.alert("post1")
            console.log(err)
        },
    });
};


const createPost = async (text, images) => {
    const formData = new FormData()
    formData.append("text", text)
    images.forEach((i) => {
        if (i.uri) {
            formData.append("files", {
                uri: i.uri,
                type: i.type,
                name: i.fileName
            });
        }
    })
    const { accessToken } = useToken.getState()
    const httpCall = await fetch(`${POST_URL}/post`, {
        method: "POST",
        headers: {
            // "content-type": "multipart/form-data",
            Authorization: "Bearer " + accessToken
        },
        body: formData
    })
    const res = await httpCall.json()
    return res
}
export const useCreatePost = () => {
    const queryClient = useQueryClient()
    return useMutation({
        mutationKey: ["posts"],
        mutationFn: ({ text, images }) => createPost(text, images),
        onSuccess: (data) => {
            queryClient.setQueryData(["posts"], (prev) => {
                if (!prev) {
                    return {
                        pages: [{ posts: [data], nextPageCursor: null }],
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
                    posts: [data, ...firstPage.posts],
                };

                return {
                    ...prev,
                    pages: [updatedFirstPage, ...prev.pages.slice(1)],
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
    const httpCall = await fetch(`${POST_URL}/post/${userId}/?cursor=${cursor}`, {
        headers: {
            Authorization: "Bearer " + accessToken
        }
    })
    const res = await httpCall.json()
    return res
}
export const useInfiniteUserPosts = ({ userId, enabled = false }) => {
    return useInfiniteQuery({
        queryKey: ["userPosts", "userId"], ///////////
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
            console.log(data)
        }
    });
};


const createComment = async (text, images, postId, isForAComment) => {
    console.log(isForAComment)
    const formData = new FormData()
    formData.append("text", text)
    formData.append("isForAComment", isForAComment)
    images.forEach((i) => {
        if (i.uri) {
            formData.append("files", {
                uri: i.uri,
                type: i.type,
                name: i.fileName
            });
        }
    })
    const { accessToken } = useToken.getState()
    const httpCall = await fetch(`${POST_URL}/post/${postId}`, {
        method: "POST",
        headers: {
            // "content-type": "multipart/form-data",
            Authorization: "Bearer " + accessToken
        },
        body: formData
    })
    const res = await httpCall.json()
    console.log(res, 999)
    if (!res.success) {
        Alert.alert("an error occured")
        throw new Error()
    }
    return res
}
export const useCreateComment = ({ postId, enabled = true }) => {
    const queryClient = useQueryClient()
    return useMutation({
        enabled: enabled,
        mutationKey: ["comments", postId],
        mutationFn: ({ text, images, postId, isForAComment }) => createComment(text, images, postId, isForAComment),
        // onMutate: async ({ postId }) => {
        //     await queryClient.cancelQueries(["posts"]);
        //     const previousData = queryClient.getQueryData(["posts"]);
        //     queryClient.setQueryData(["posts"], (prev) => {
        //         if (!prev) return prev;
        //         return {
        //             ...prev,
        //             pages: prev.pages.map((page) => ({
        //                 ...page,
        //                 posts: page.posts.map((post) =>
        //                     post._id === postId
        //                         ? { ...post, noOfComments: post.noOfComments + 1 }
        //                         : post
        //                 ),
        //             })),
        //         };
        //     });
        //     return { previousData };
        // },
        onSuccess: (data) => {
            queryClient.setQueryData(["comments", postId], (prev) => {
                if (!prev) {
                    console.log("no prev data")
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
        },

        onError: (err, variables, context) => {
            console.log(err)
            // queryClient.setQueryData(["posts"], context.previousData);
        },

        onSettled: () => {
            queryClient.invalidateQueries(["posts"]);
        },
    })
};


export const likePost = async (postId) => {
    const { accessToken } = useToken.getState()
    const httpCall = await fetch(`${POST_URL}/post/like/${postId}`, {
        method: "POST",
        headers: {
            Authorization: "Bearer " + accessToken
        }
    })
    const res = await httpCall.json()
    console.log(res)
    return res
}
